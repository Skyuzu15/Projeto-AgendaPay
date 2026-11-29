import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { RecursoNaoEncontradoError } from '../../../shared/errors/concrete-errors.js';
import type { EventEnvelope } from '../../../shared/events/event-envelope.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import type { InboxRepository } from '../../../shared/events/inbox-repository.js';
import { Notificacao, type StatusNotificacao } from '../domain/notificacao.js';
import type {
  NotificacaoGateway
} from '../infrastructure/notificacao-gateway.js';
import type {
  NotificacaoRepository,
  NotificacaoRow
} from '../infrastructure/notificacao-repository.js';

export const CONSUMIDOR_NOTIFICACOES = 'notificacoes';

export const registrarNotificacaoSchema = z.object({
  usuarioId: z.string().uuid('usuarioId deve ser um UUID'),
  tipo: z.string().trim().min(1).max(100),
  canal: z.string().trim().min(1).max(50),
  titulo: z.string().trim().min(1).max(200),
  corpo: z.string().trim().min(1).max(5_000)
});

export const listarNotificacoesSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20)
});

export type RegistrarNotificacaoDto = z.infer<
  typeof registrarNotificacaoSchema
>;
export type ListarNotificacoesDto = z.infer<typeof listarNotificacoesSchema>;

export interface NotificacaoResposta {
  id: string;
  usuarioId: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
  status: StatusNotificacao;
  lidaEm: string | null;
  criadoEm: string;
}

export interface NotificacaoServiceDependencies {
  repository: NotificacaoRepository;
  gateway?: NotificacaoGateway;
}

export interface ResultadoProcessamentoEvento {
  duplicado: boolean;
  notificacoes: NotificacaoResposta[];
}

interface ComandoNotificacao {
  usuarioId: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
}

export class NotificacaoService {
  constructor(private readonly deps: NotificacaoServiceDependencies) {}

  async registrar(
    dto: RegistrarNotificacaoDto
  ): Promise<NotificacaoResposta> {
    const row = await this.deps.repository.criar({
      id: randomUUID(),
      usuarioId: dto.usuarioId,
      tipo: dto.tipo,
      canal: dto.canal,
      titulo: dto.titulo,
      corpo: dto.corpo
    });
    const notificacao = this.paraDominio(row);
    await this.deps.gateway?.enviar(notificacao);
    return this.paraResposta(row);
  }

  async listar(
    usuarioId: string,
    dto: ListarNotificacoesDto
  ): Promise<{
    itens: NotificacaoResposta[];
    total: number;
    pagina: number;
    tamanho: number;
  }> {
    const pagina = await this.deps.repository.listarPorUsuario(
      usuarioId,
      dto.pagina,
      dto.tamanho
    );
    return {
      itens: pagina.itens.map((item) => this.paraResposta(item)),
      total: pagina.total,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    };
  }

  async marcarComoLida(
    id: string,
    usuarioId: string
  ): Promise<NotificacaoResposta> {
    const row = await this.deps.repository.marcarComoLida(id, usuarioId);
    if (!row) {
      throw new RecursoNaoEncontradoError('Notificação', id);
    }
    return this.paraResposta(row);
  }

  async registrarComCliente(
    client: PoolClient,
    dto: RegistrarNotificacaoDto
  ): Promise<NotificacaoRow> {
    return this.deps.repository.criarComCliente(client, {
      id: randomUUID(),
      usuarioId: dto.usuarioId,
      tipo: dto.tipo,
      canal: dto.canal,
      titulo: dto.titulo,
      corpo: dto.corpo
    });
  }

  async processarEvento(
    envelope: EventEnvelope,
    inbox: InboxRepository
  ): Promise<ResultadoProcessamentoEvento> {
    const comandos = await this.comandosDoEvento(envelope);
    return this.deps.repository.transacionar(async (client) => {
      const duplicado = await inbox.jaProcessado(
        client,
        CONSUMIDOR_NOTIFICACOES,
        envelope.eventId
      );
      if (duplicado) {
        return { duplicado: true, notificacoes: [] };
      }

      const notificacoes: NotificacaoResposta[] = [];
      for (const comando of comandos) {
        const row = await this.registrarComCliente(client, comando);
        notificacoes.push(this.paraResposta(row));
      }

      await inbox.registrar(
        client,
        CONSUMIDOR_NOTIFICACOES,
        envelope.eventId,
        envelope.type,
        'processado',
        notificacoes.length + ' notificação(ões) criada(s)'
      );

      return { duplicado: false, notificacoes };
    });
  }

  private async comandosDoEvento(
    envelope: EventEnvelope
  ): Promise<ComandoNotificacao[]> {
    if (
      envelope.type === EVENT_NAMES.AGENDAMENTO_CRIADO ||
      envelope.type === EVENT_NAMES.AGENDAMENTO_CANCELADO
    ) {
      return this.comandosDeAgendamento(envelope);
    }
    if (envelope.type === EVENT_NAMES.PAGAMENTO_CONFIRMADO) {
      return this.comandosDePagamento(envelope);
    }
    return [];
  }

  private async comandosDeAgendamento(
    envelope: EventEnvelope
  ): Promise<ComandoNotificacao[]> {
    const clienteId = this.textoDoPayload(envelope.payload, 'clienteId');
    const profissionalId = this.textoDoPayload(
      envelope.payload,
      'profissionalId'
    );
    const agendamentoId = this.textoDoPayload(
      envelope.payload,
      'agendamentoId'
    );
    const cancelado =
      envelope.type === EVENT_NAMES.AGENDAMENTO_CANCELADO;
    const comandos: ComandoNotificacao[] = [];

    if (clienteId) {
      comandos.push({
        usuarioId: clienteId,
        tipo: envelope.type,
        canal: 'IN_APP',
        titulo: cancelado ? 'Agendamento cancelado' : 'Agendamento criado',
        corpo: cancelado
          ? 'Seu agendamento' +
            (agendamentoId ? ' ' + agendamentoId : '') +
            ' foi cancelado.'
          : 'Seu agendamento' +
            (agendamentoId ? ' ' + agendamentoId : '') +
            ' foi criado.'
      });
    }

    if (profissionalId) {
      const usuarioIdProfissional =
        await this.deps.repository.usuarioIdDoProfissional(profissionalId);
      if (usuarioIdProfissional && usuarioIdProfissional !== clienteId) {
        comandos.push({
          usuarioId: usuarioIdProfissional,
          tipo: envelope.type,
          canal: 'IN_APP',
          titulo: cancelado
            ? 'Agendamento cancelado'
            : 'Novo agendamento',
          corpo: cancelado
            ? 'O agendamento' +
              (agendamentoId ? ' ' + agendamentoId : '') +
              ' foi cancelado.'
            : 'Você recebeu um novo agendamento' +
              (agendamentoId ? ' ' + agendamentoId : '') +
              '.'
        });
      }
    }

    return comandos;
  }

  private comandosDePagamento(
    envelope: EventEnvelope
  ): ComandoNotificacao[] {
    const usuarioId = this.textoDoPayload(envelope.payload, 'usuarioId');
    const pagamentoId = this.textoDoPayload(envelope.payload, 'pagamentoId');
    if (!usuarioId) {
      return [];
    }
    return [
      {
        usuarioId,
        tipo: envelope.type,
        canal: 'IN_APP',
        titulo: 'Pagamento confirmado',
        corpo:
          'O pagamento' +
          (pagamentoId ? ' ' + pagamentoId : '') +
          ' foi confirmado.'
      }
    ];
  }

  private textoDoPayload(
    payload: Record<string, unknown>,
    campo: string
  ): string | undefined {
    const valor = payload[campo];
    return typeof valor === 'string' && valor.length > 0 ? valor : undefined;
  }

  private paraDominio(row: NotificacaoRow): Notificacao {
    return Notificacao.restaurar({
      id: row.id,
      usuarioId: row.usuario_id,
      tipo: row.tipo,
      canal: row.canal,
      titulo: row.titulo,
      corpo: row.corpo,
      status: row.status === 'LIDA' ? 'LIDA' : 'PENDENTE',
      lidaEm: row.lida_em,
      criadoEm: row.criado_em
    });
  }

  private paraResposta(row: NotificacaoRow): NotificacaoResposta {
    return {
      id: row.id,
      usuarioId: row.usuario_id,
      tipo: row.tipo,
      canal: row.canal,
      titulo: row.titulo,
      corpo: row.corpo,
      status: row.status === 'LIDA' ? 'LIDA' : 'PENDENTE',
      lidaEm: row.lida_em ? row.lida_em.toISOString() : null,
      criadoEm: row.criado_em.toISOString()
    };
  }
}
