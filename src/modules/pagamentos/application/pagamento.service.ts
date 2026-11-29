import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { withTransaction } from '../../../shared/database/pool.js';
import {
  IdempotenciaConflitanteError,
  OperacaoNaoPermitidaError,
  RecursoNaoEncontradoError
} from '../../../shared/errors/concrete-errors.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import { buildEnvelope } from '../../../shared/events/event-envelope.js';
import { OutboxRepository } from '../../../shared/events/outbox-repository.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import {
  PagamentoNaoEncontradoError,
  PagamentoNaoReembolsavelError
} from '../domain/errors.js';
import { PagamentoRepository, type PagamentoRow } from '../infrastructure/pagamento-repository.js';
import type {
  PagamentoGateway,
  RespostaGateway
} from '../infrastructure/gateway/pagamento-gateway.js';
import type {
  CriarPagamentoDto,
  ListarPagamentosDto,
  ReembolsarPagamentoDto
} from './dto/pagamento.dto.js';

export interface ContextoPagamento {
  requestId: string;
  correlationId: string;
  usuarioId: string;
  role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
}

export interface PagamentoResumido {
  id: string;
  agendamentoId: string;
  usuarioId: string;
  valorCentavos: number;
  moeda: string;
  metodo: string;
  status: string;
  tentativas: number;
  gatewayReferencia: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export class PagamentoService {
  constructor(
    private readonly deps: {
      pool: Pool;
      repositorio: PagamentoRepository;
      outbox: OutboxRepository;
      gateway: PagamentoGateway;
      logger: AppLogger;
    }
  ) {}

  async criar(
    dto: CriarPagamentoDto,
    contexto: ContextoPagamento
  ): Promise<PagamentoResumido> {
    const hash = this.hashRequisicao(dto);

    // Transacao curta 1: idempotencia, pagamento ativo e criacao do pagamento
    // como PENDENTE. Nenhuma chamada externa acontece dentro desta transacao.
    const resultado = await withTransaction(this.deps.pool, async (client) => {
      const existente = await this.deps.repositorio.buscarIdempotencia(
        contexto.usuarioId,
        dto.idempotencyKey,
        client
      );
      if (existente) {
        if (existente.hash_requisicao !== hash) {
          throw new IdempotenciaConflitanteError(dto.idempotencyKey);
        }
        const anterior = await this.deps.repositorio.consultarPorId(
          existente.pagamento_id,
          client
        );
        if (anterior) {
          return { pagamento: anterior };
        }
      }

      const pagamentoExistente =
        await this.deps.repositorio.consultarAtivoPorAgendamento(dto.agendamentoId, client);
      if (pagamentoExistente) {
        this.deps.logger.info(
          {
            message: 'payment.reused',
            pagamentoId: pagamentoExistente.id,
            agendamentoId: dto.agendamentoId
          },
          'retomada do pagamento já existente para o agendamento'
        );
        return { pagamento: pagamentoExistente };
      }

      const agendamento = await this.deps.repositorio.valorDoAgendamento(
        dto.agendamentoId,
        client
      );
      if (!agendamento) {
        throw new RecursoNaoEncontradoError('Agendamento', dto.agendamentoId);
      }

      const pagamento = await this.deps.repositorio.criar(
        {
          id: randomUUID(),
          agendamentoId: dto.agendamentoId,
          usuarioId: contexto.usuarioId,
          valorCentavos: agendamento.valor_centavos,
          metodo: dto.metodo
        },
        client
      );

      await this.deps.repositorio.registrarIdempotencia(
        {
          usuarioId: contexto.usuarioId,
          chave: dto.idempotencyKey,
          hashRequisicao: hash,
          pagamentoId: pagamento.id
        },
        client
      );

      return { pagamento };
    });

    // Fora de qualquer transacao: registro da tentativa e chamada ao gateway.
    if (resultado.pagamento.status === 'PENDENTE') {
      await this.processar(resultado.pagamento.id, contexto.correlationId);
    }

    const atualizado = await this.deps.repositorio.consultarPorId(resultado.pagamento.id);
    return this.paraResumido(atualizado ?? resultado.pagamento);
  }

  /**
   * Gatilho automatico: o consumo de agendamento.criado inicia a tentativa de
   * pagamento. A rota de criacao apenas retoma a tentativa existente, de modo
   * que nunca existe mais de um pagamento ativo por agendamento.
   */
  async iniciarPorAgendamento(
    agendamentoId: string,
    correlationId: string
  ): Promise<PagamentoResumido | null> {
    // Transacao curta 1: consulta do pagamento ativo e criacao do pagamento
    // como PENDENTE, quando ainda nao existe pagamento ativo para o agendamento.
    const pagamento = await withTransaction(this.deps.pool, async (client) => {
      const existente =
        await this.deps.repositorio.consultarAtivoPorAgendamento(agendamentoId, client);
      if (existente) {
        return existente;
      }

      const agendamento = await this.deps.repositorio.valorDoAgendamento(agendamentoId, client);
      if (!agendamento) {
        return null;
      }

      return this.deps.repositorio.criar(
        {
          id: randomUUID(),
          agendamentoId,
          usuarioId: agendamento.cliente_id,
          valorCentavos: agendamento.valor_centavos,
          metodo: 'PIX'
        },
        client
      );
    });

    if (!pagamento) {
      return null;
    }

    // Fora de qualquer transacao: registro da tentativa e chamada ao gateway.
    if (pagamento.status === 'PENDENTE') {
      await this.processar(pagamento.id, correlationId);
    }

    const atualizado = await this.deps.repositorio.consultarPorId(pagamento.id);
    return atualizado ? this.paraResumido(atualizado) : null;
  }

  async listar(
    dto: ListarPagamentosDto,
    contexto: ContextoPagamento
  ): Promise<{
    itens: PagamentoResumido[];
    total: number;
    pagina: number;
    tamanho: number;
  }> {
    const filtro =
      contexto.role === 'ADMIN'
        ? { agendamentoId: dto.agendamentoId }
        : { usuarioId: contexto.usuarioId, agendamentoId: dto.agendamentoId };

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
    contexto: ContextoPagamento
  ): Promise<PagamentoResumido> {
    const pagamento = await this.deps.repositorio.consultarPorId(id);
    if (!pagamento) {
      throw new PagamentoNaoEncontradoError(id);
    }
    if (
      contexto.role !== 'ADMIN' &&
      pagamento.usuario_id !== contexto.usuarioId &&
      contexto.role !== 'PROFESSIONAL'
    ) {
      throw new OperacaoNaoPermitidaError('pagamento de outro usuário');
    }
    return this.paraResumido(pagamento);
  }

  async reembolsar(
    id: string,
    dto: ReembolsarPagamentoDto,
    contexto: ContextoPagamento
  ): Promise<PagamentoResumido> {
    if (contexto.role !== 'ADMIN') {
      throw new OperacaoNaoPermitidaError('somente ADMIN pode reembolsar');
    }
    const pagamento = await this.deps.repositorio.consultarPorId(id);
    if (!pagamento) {
      throw new PagamentoNaoEncontradoError(id);
    }
    if (pagamento.status !== 'CONFIRMADO') {
      throw new PagamentoNaoReembolsavelError(id, pagamento.status);
    }

    const atualizado = await withTransaction(this.deps.pool, async (client) => {
      const resultado = await this.deps.repositorio.atualizarStatus(
        id,
        'REEMBOLSADO',
        undefined,
        client
      );
      const envelope = buildEnvelope({
        type: EVENT_NAMES.PAGAMENTO_REEMBOLSADO,
        aggregateId: id,
        aggregateType: 'Pagamento',
        correlationId: contexto.correlationId,
        payload: {
          pagamentoId: id,
          agendamentoId: pagamento.agendamento_id,
          usuarioId: pagamento.usuario_id,
          valorCentavos: pagamento.valor_centavos,
          moeda: pagamento.moeda,
          motivo: dto.motivo
        }
      });
      await this.deps.outbox.enqueue(client, envelope);
      return resultado;
    });

    return this.paraResumido(atualizado ?? pagamento);
  }

  private async processar(pagamentoId: string, correlationId: string): Promise<void> {
    const pagamento = await this.deps.repositorio.consultarPorId(pagamentoId);
    if (!pagamento) {
      throw new PagamentoNaoEncontradoError(pagamentoId);
    }
    if (pagamento.status !== 'PENDENTE') {
      return;
    }

    // Fora de transacao: o registro da tentativa e a chamada ao gateway nao
    // seguram conexao do pool e nao podem ser desfeitos por rollback.
    await this.deps.repositorio.registrarTentativa(pagamentoId);

    let resposta: RespostaGateway;
    try {
      resposta = await this.deps.gateway.autorizar({
        referencia: pagamento.id,
        valorCentavos: pagamento.valor_centavos,
        moeda: pagamento.moeda,
        metodo: pagamento.metodo
      });
    } catch (erro) {
      // O pagamento continua gravado: volta a PENDENTE, com a contagem de
      // tentativas preservada, para retomada posterior.
      await this.deps.repositorio.atualizarStatus(pagamentoId, 'PENDENTE');
      this.deps.logger.error(
        {
          message: 'payment.gateway_unavailable',
          pagamentoId,
          correlationId,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'gateway indisponível: pagamento mantido como pendente para retomada'
      );
      throw erro;
    }

    const status = resposta.aprovado ? 'CONFIRMADO' : 'FALHOU';

    // Transacao curta 2: status do pagamento e evento da outbox na mesma
    // transacao.
    await withTransaction(this.deps.pool, async (client) => {
      await this.deps.repositorio.atualizarStatus(
        pagamentoId,
        status,
        resposta.codigoAutorizacao,
        client
      );
      const envelope = buildEnvelope({
        type: resposta.aprovado
          ? EVENT_NAMES.PAGAMENTO_CONFIRMADO
          : EVENT_NAMES.PAGAMENTO_FALHOU,
        aggregateId: pagamentoId,
        aggregateType: 'Pagamento',
        correlationId,
        payload: resposta.aprovado
          ? {
              pagamentoId,
              agendamentoId: pagamento.agendamento_id,
              usuarioId: pagamento.usuario_id,
              valorCentavos: pagamento.valor_centavos,
              moeda: pagamento.moeda,
              codigoAutorizacao: resposta.codigoAutorizacao
            }
          : {
              pagamentoId,
              agendamentoId: pagamento.agendamento_id,
              usuarioId: pagamento.usuario_id,
              valorCentavos: pagamento.valor_centavos,
              moeda: pagamento.moeda,
              motivo: resposta.motivo ?? 'recusa do provedor'
            }
      });
      await this.deps.outbox.enqueue(client, envelope);
    });

    this.deps.logger.info(
      {
        message: 'payment.processed',
        pagamentoId,
        status,
        tentativas: pagamento.tentativas + 1
      },
      'processamento de pagamento concluído'
    );
  }

  private hashRequisicao(dto: CriarPagamentoDto): string {
    return createHash('sha256')
      .update(
        JSON.stringify({
          agendamentoId: dto.agendamentoId,
          metodo: dto.metodo
        })
      )
      .digest('hex');
  }

  private paraResumido(row: PagamentoRow): PagamentoResumido {
    return {
      id: row.id,
      agendamentoId: row.agendamento_id,
      usuarioId: row.usuario_id,
      valorCentavos: row.valor_centavos,
      moeda: row.moeda,
      metodo: row.metodo,
      status: row.status,
      tentativas: row.tentativas,
      gatewayReferencia: row.gateway_referencia,
      criadoEm: row.criado_em.toISOString(),
      atualizadoEm: row.atualizado_em.toISOString()
    };
  }
}
