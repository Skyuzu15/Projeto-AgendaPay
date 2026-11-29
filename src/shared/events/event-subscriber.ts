import type { Redis } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';
import { parseEnvelope, type EventEnvelope } from './event-envelope.js';

export type EventHandler = (
  envelope: EventEnvelope
) => Promise<void>;

export interface SubscriberOptions {
  consumidor: string;
  aoConfirmar?: (envelope: EventEnvelope) => Promise<void>;
}

interface RegistroHandler {
  handler: EventHandler;
  consumidor: string;
}

/**
 * Consumidor de eventos do Pub/Sub. Cada consumo gera um log estruturado com
 * o resultado e o indicador de duplicidade, permitindo medir o atraso e a
 * taxa de erro por consumidor. O mesmo evento pode ter varios handlers
 * registrados, um por contexto interessado, e todos sao executados.
 */
export class EventSubscriber {
  private readonly handlers = new Map<string, RegistroHandler[]>();

  constructor(
    private readonly redis: Redis,
    private readonly logger: AppLogger,
    private readonly canal: string
  ) {}

  on(tipo: string, handler: EventHandler, consumidor = 'agendapay'): void {
    const registros = this.handlers.get(tipo) ?? [];
    registros.push({ handler, consumidor });
    this.handlers.set(tipo, registros);
  }

  async start(opcoes: SubscriberOptions): Promise<void> {
    await this.redis.subscribe(this.canal);
    this.redis.on('message', (canal: string, mensagem: string) => {
      if (canal !== this.canal) {
        return;
      }
      void this.processar(mensagem, opcoes);
    });
    this.logger.info(
      { message: 'event.subscriber_started', canal: this.canal, consumidor: opcoes.consumidor },
      'consumidor de eventos iniciado'
    );
  }

  async stop(): Promise<void> {
    await this.redis.unsubscribe(this.canal);
  }

  private async processar(
    mensagem: string,
    opcoes: SubscriberOptions
  ): Promise<void> {
    const envelope = parseEnvelope(mensagem);
    if (!envelope) {
      this.logger.warn(
        { message: 'event.consume_rejected', consumidor: opcoes.consumidor },
        'mensagem de evento inválida descartada'
      );
      return;
    }

    const registros = this.handlers.get(envelope.type);
    if (!registros || registros.length === 0) {
      this.logger.debug(
        {
          message: 'event.consume_ignored',
          eventType: envelope.type,
          eventId: envelope.eventId,
          consumidor: opcoes.consumidor
        },
        'evento sem handler registrado neste consumidor'
      );
      return;
    }

    let todosProcessados = true;
    for (const registro of registros) {
      const startedAt = process.hrtime.bigint();
      try {
        await registro.handler(envelope);
        this.logger.info(
          {
            message: 'event.consumed',
            eventType: envelope.type,
            eventId: envelope.eventId,
            correlationId: envelope.correlationId,
            consumidor: registro.consumidor,
            outcome: 'success',
            duplicate: false,
            durationMs: Math.round(
              (Number(process.hrtime.bigint() - startedAt) / 1_000_000) * 100
            ) / 100
          },
          'evento consumido'
        );
      } catch (erro) {
        todosProcessados = false;
        this.logger.error(
          {
            message: 'event.consume_failed',
            eventType: envelope.type,
            eventId: envelope.eventId,
            correlationId: envelope.correlationId,
            consumidor: registro.consumidor,
            outcome: 'error',
            erro: erro instanceof Error ? erro.message : String(erro)
          },
          'falha no consumo do evento'
        );
      }
    }

    if (todosProcessados) {
      await opcoes.aoConfirmar?.(envelope);
    }
  }
}
