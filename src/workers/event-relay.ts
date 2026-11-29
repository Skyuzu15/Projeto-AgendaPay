import type { Pool } from 'pg';
import type { EventPublisher } from '../shared/events/event-publisher.js';
import { OutboxRepository } from '../shared/events/outbox-repository.js';
import type { EventEnvelope } from '../shared/events/event-envelope.js';
import type { AppLogger } from '../shared/logger/logger.js';

export interface RelayOptions {
  pollIntervalMs: number;
  batchSize: number;
  reconciliationIntervalMs: number;
  reconciliationMaxRepublishes: number;
  janelaConfirmacaoMinutos: number;
}

/**
 * Relay da outbox: le os eventos gravados nas transacoes de dominio e publica
 * no Redis Pub/Sub. A reconciliacao republica eventos publicados que nao
 * receberam confirmacao do consumidor, com limite de tentativas.
 */
export class EventRelay {
  private timer: NodeJS.Timeout | null = null;
  private timerReconciliacao: NodeJS.Timeout | null = null;
  private executando = false;

  constructor(
    private readonly deps: {
      pool: Pool;
      outbox: OutboxRepository;
      publisher: EventPublisher;
      logger: AppLogger;
    },
    private readonly opcoes: RelayOptions
  ) {}

  start(): void {
    this.timer = setInterval(() => {
      void this.processar();
    }, this.opcoes.pollIntervalMs);
    this.timer.unref?.();

    this.timerReconciliacao = setInterval(() => {
      void this.reconciliar();
    }, this.opcoes.reconciliationIntervalMs);
    this.timerReconciliacao.unref?.();

    this.deps.logger.info(
      {
        message: 'event.relay_started',
        pollIntervalMs: this.opcoes.pollIntervalMs,
        reconciliationIntervalMs: this.opcoes.reconciliationIntervalMs
      },
      'relay de eventos iniciado'
    );
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.timerReconciliacao) clearInterval(this.timerReconciliacao);
    this.timer = null;
    this.timerReconciliacao = null;
  }

  async processar(): Promise<number> {
    if (this.executando) {
      return 0;
    }
    this.executando = true;
    let publicados = 0;
    try {
      const pendentes = await this.deps.outbox.listarPendentes(
        this.opcoes.batchSize
      );
      for (const linha of pendentes) {
        try {
          const envelope = linha.payload as unknown as EventEnvelope;
          await this.deps.publisher.publish(envelope);
          await this.deps.outbox.marcarPublicado(linha.id);
          publicados += 1;
        } catch (erro) {
          await this.deps.outbox.registrarFalhaPublicacao(
            linha.id,
            erro instanceof Error ? erro.message : String(erro)
          );
        }
      }
    } catch (erro) {
      this.deps.logger.error(
        {
          message: 'event.relay_failed',
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao processar a outbox'
      );
    } finally {
      this.executando = false;
    }
    return publicados;
  }

  async reconciliar(): Promise<number> {
    try {
      const semConfirmacao = await this.deps.outbox.listarSemConfirmacao(
        this.opcoes.janelaConfirmacaoMinutos,
        this.opcoes.reconciliationMaxRepublishes
      );
      let republicados = 0;
      for (const linha of semConfirmacao) {
        const envelope = linha.payload as unknown as EventEnvelope;
        await this.deps.publisher.publish(envelope);
        await this.deps.outbox.marcarPublicado(linha.id);
        this.deps.logger.warn(
          {
            message: 'event.reconciled',
            eventId: linha.event_id,
            eventType: linha.event_type,
            tentativas: linha.publish_attempts + 1
          },
          'evento republicado pela reconciliação'
        );
        republicados += 1;
      }
      return republicados;
    } catch (erro) {
      this.deps.logger.error(
        {
          message: 'event.reconciliation_failed',
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha na reconciliação da outbox'
      );
      return 0;
    }
  }
}
