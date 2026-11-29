import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import type { CacheAside } from '../../../shared/cache/cache-aside.js';
import { cacheKeys } from '../../../shared/cache/cache-keys.js';
import { IdempotenciaConflitanteError, RecursoNaoEncontradoError } from '../../../shared/errors/concrete-errors.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import { buildEnvelope } from '../../../shared/events/event-envelope.js';
import { OutboxRepository } from '../../../shared/events/outbox-repository.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import { withTransaction } from '../../../shared/database/pool.js';
import { HorarioInvalidoError, ServicoIndisponivelError } from '../domain/errors.js';
import { AgendamentoRepository } from '../infrastructure/agendamento-repository.js';
import type {
  CancelarAgendamentoDto,
  CriarAgendamentoDto,
  ListarAgendamentosDto
} from './dto/agendamento.dto.js';

export interface ContextoRequisicao {
  requestId: string;
  correlationId: string;
  clienteId: string;
  profissionalId?: string;
  role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
}

export interface AgendamentoResumido {
  id: string;
  servicoId: string;
  profissionalId: string;
  clienteId: string;
  inicio: string;
  fim: string;
  valorCentavos: number;
  status: string;
  criadoEm: string;
}

export class AgendamentoService {
  constructor(
    private readonly deps: {
      pool: Pool;
      repositorio: AgendamentoRepository;
      outbox: OutboxRepository;
      cache: CacheAside;
      logger: AppLogger;
      ttlAgendaSegundos: number;
    }
  ) {}

  async criar(
    dto: CriarAgendamentoDto,
    contexto: ContextoRequisicao
  ): Promise<AgendamentoResumido> {
    const hash = this.hashRequisicao(dto);

    const resultado = await withTransaction(this.deps.pool, async (client) => {
      const existente = await this.deps.repositorio.buscarIdempotencia(
        contexto.clienteId,
        dto.idempotencyKey,
        client
      );
      if (existente) {
        if (existente.hash_requisicao !== hash) {
          throw new IdempotenciaConflitanteError(dto.idempotencyKey);
        }
        const anterior = await this.deps.repositorio.consultarPorId(
          existente.agendamento_id,
          client
        );
        if (anterior) {
          return { agendamento: anterior, repetido: true };
        }
      }

      const servico = await this.deps.repositorio.servicoPublico(dto.servicoId, client);
      if (!servico || !servico.ativo) {
        throw new ServicoIndisponivelError({ servicoId: dto.servicoId });
      }

      const inicio = new Date(dto.inicio);
      if (Number.isNaN(inicio.getTime())) {
        throw new HorarioInvalidoError({ inicio: dto.inicio });
      }
      const fim = new Date(inicio.getTime() + servico.duracao_minutos * 60_000);

      const criado = await this.deps.repositorio.criar(
        {
          id: randomUUID(),
          servicoId: servico.id,
          profissionalId: servico.profissional_id,
          clienteId: contexto.clienteId,
          inicio,
          fim,
          valorCentavos: servico.preco_centavos
        },
        client
      );

      await this.deps.repositorio.registrarIdempotencia(
        {
          clienteId: contexto.clienteId,
          chave: dto.idempotencyKey,
          hashRequisicao: hash,
          agendamentoId: criado.id
        },
        client
      );

      const envelope = buildEnvelope({
        type: EVENT_NAMES.AGENDAMENTO_CRIADO,
        aggregateId: criado.id,
        aggregateType: 'Agendamento',
        correlationId: contexto.correlationId,
        payload: {
          agendamentoId: criado.id,
          servicoId: criado.servico_id,
          profissionalId: criado.profissional_id,
          clienteId: criado.cliente_id,
          inicio: criado.inicio.toISOString(),
          fim: criado.fim.toISOString(),
          valorCentavos: criado.valor_centavos,
          moeda: 'BRL'
        }
      });
      await this.deps.outbox.enqueue(client, envelope);

      return { agendamento: criado, repetido: false };
    });

    if (resultado.repetido) {
      this.deps.logger.info(
        {
          message: 'aplicacao.agendamento_idempotente',
          agendamentoId: resultado.agendamento.id,
          idempotencyKey: dto.idempotencyKey
        },
        'requisição repetida devolve o agendamento existente'
      );
      return this.paraResumido(resultado.agendamento);
    }

    await this.invalidarDisponibilidade(resultado.agendamento.profissional_id);

    this.deps.logger.info(
      {
        message: 'agendamento.criado',
        agendamentoId: resultado.agendamento.id,
        profissionalId: resultado.agendamento.profissional_id,
        valorCentavos: resultado.agendamento.valor_centavos
      },
      'agendamento criado'
    );

    return this.paraResumido(resultado.agendamento);
  }

  async listar(
    dto: ListarAgendamentosDto,
    contexto: ContextoRequisicao
  ): Promise<{ itens: AgendamentoResumido[]; total: number; pagina: number; tamanho: number }> {
    const filtro =
      contexto.role === 'PROFESSIONAL'
        ? { profissionalId: contexto.profissionalId, status: dto.status }
        : contexto.role === 'ADMIN'
          ? { status: dto.status }
          : { clienteId: contexto.clienteId, status: dto.status };

    const pagina = await this.deps.repositorio.listar({
      ...filtro,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    });

    return {
      itens: pagina.itens.map((item) => this.paraResumido(item)),
      total: pagina.total,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    };
  }

  async consultar(
    id: string,
    contexto: ContextoRequisicao
  ): Promise<AgendamentoResumido> {
    const agendamento = await this.deps.repositorio.consultarPorId(id);
    if (!agendamento) {
      throw new RecursoNaoEncontradoError('Agendamento', id);
    }
    const autorizado =
      contexto.role === 'ADMIN' ||
      agendamento.cliente_id === contexto.clienteId ||
      agendamento.profissional_id === contexto.profissionalId;
    if (!autorizado) {
      throw new RecursoNaoEncontradoError('Agendamento', id);
    }
    return this.paraResumido(agendamento);
  }

  async cancelar(
    id: string,
    dto: CancelarAgendamentoDto,
    contexto: ContextoRequisicao
  ): Promise<AgendamentoResumido> {
    const canceladoEm = new Date();

    const resultado = await withTransaction(this.deps.pool, async (client) => {
      const agendamento = await this.deps.repositorio.consultarPorId(id, client);
      if (!agendamento) {
        throw new RecursoNaoEncontradoError('Agendamento', id);
      }
      const autorizado =
        contexto.role === 'ADMIN' ||
        agendamento.cliente_id === contexto.clienteId ||
        agendamento.profissional_id === contexto.profissionalId;
      if (!autorizado) {
        throw new RecursoNaoEncontradoError('Agendamento', id);
      }
      if (agendamento.status === 'CANCELADO') {
        return { agendamento, atualizado: null, cancelado: false };
      }
      if (agendamento.status === 'EXPIRADO' || agendamento.status === 'FALHO') {
        throw new RecursoNaoEncontradoError('Agendamento', id);
      }

      const atualizado = await this.deps.repositorio.atualizarStatus(
        id,
        'CANCELADO',
        { canceladoEm, motivoCancelamento: dto.motivo },
        client
      );
      const envelope = buildEnvelope({
        type: EVENT_NAMES.AGENDAMENTO_CANCELADO,
        aggregateId: id,
        aggregateType: 'Agendamento',
        correlationId: contexto.correlationId,
        payload: {
          agendamentoId: id,
          clienteId: agendamento.cliente_id,
          profissionalId: agendamento.profissional_id,
          servicoId: agendamento.servico_id,
          motivo: dto.motivo,
          canceladoEm: canceladoEm.toISOString()
        }
      });
      await this.deps.outbox.enqueue(client, envelope);
      return { agendamento, atualizado, cancelado: true };
    });

    if (!resultado.cancelado) {
      return this.paraResumido(resultado.agendamento);
    }

    await this.invalidarDisponibilidade(resultado.agendamento.profissional_id);

    this.deps.logger.info(
      { message: 'agendamento.cancelado', agendamentoId: id },
      'agendamento cancelado'
    );

    return this.paraResumido(
      resultado.atualizado ?? { ...resultado.agendamento, status: 'CANCELADO', cancelado_em: canceladoEm }
    );
  }

  async disponibilidade(
    profissionalId: string,
    data: string
  ): Promise<{ data: string; slots: string[] }> {
    const chave = cacheKeys.disponibilidade(profissionalId, data);
    const resultado = await this.deps.cache.getOrSet(
      chave,
      async () => {
        const dia = new Date(data + 'T00:00:00.000Z');
        const diaSemana = dia.getUTCDay();
        const horarios = await this.deps.repositorio.horariosDeTrabalho(
          profissionalId,
          diaSemana
        );
        if (horarios.length === 0) {
          return { data, slots: [] as string[] };
        }
        const ocupados = await this.deps.repositorio.occupiedSlots(profissionalId, dia);
        const slots: string[] = [];
        for (const horario of horarios) {
          const duracao = horario.duracao_padrao_minutos * 60_000;
          for (
            let minuto = horario.inicio_minuto;
            minuto + horario.duracao_padrao_minutos <= horario.fim_minuto;
            minuto += horario.duracao_padrao_minutos
          ) {
            const inicio = new Date(dia.getTime() + minuto * 60_000);
            const fim = new Date(inicio.getTime() + duracao);
            const conflito = ocupados.some(
              (ocupado) => ocupado.inicio < fim && ocupado.fim > inicio
            );
            if (!conflito) {
              slots.push(inicio.toISOString());
            }
          }
        }
        return { data, slots };
      },
      { ttlSeconds: this.deps.ttlAgendaSegundos }
    );
    return resultado.valor;
  }

  private async invalidarDisponibilidade(profissionalId: string): Promise<void> {
    await this.deps.cache.invalidateByPrefix(cacheKeys.disponibilidadePrefixo(profissionalId));
  }

  private hashRequisicao(dto: CriarAgendamentoDto): string {
    return createHash('sha256')
      .update(JSON.stringify({ servicoId: dto.servicoId, inicio: dto.inicio }))
      .digest('hex');
  }

  private paraResumido(row: {
    id: string;
    servico_id: string;
    profissional_id: string;
    cliente_id: string;
    inicio: Date;
    fim: Date;
    valor_centavos: number;
    status: string;
    criado_em: Date;
  }): AgendamentoResumido {
    return {
      id: row.id,
      servicoId: row.servico_id,
      profissionalId: row.profissional_id,
      clienteId: row.cliente_id,
      inicio: row.inicio.toISOString(),
      fim: row.fim.toISOString(),
      valorCentavos: row.valor_centavos,
      status: row.status,
      criadoEm: row.criado_em.toISOString()
    };
  }
}
