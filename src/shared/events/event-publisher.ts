import type { Redis } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';
import type { EventEnvelope } from './event-envelope.js';

export class EventPublisher {
  constructor(
    private readonly redis: Redis,
    private readonly logger: AppLogger,
    private readonly canal: string
  ) {}

  async publish(envelope: EventEnvelope): Promise<void> {
    const startedAt = process.hrtime.bigint();
    try {
      await this.redis.publish(this.canal, JSON.stringify(envelope));
      this.logger.info(
        {
          message: 'event.published',
          eventType: envelope.type,
          eventId: envelope.eventId,
          correlationId: envelope.correlationId,
          aggregateId: envelope.aggregate.id,
          canal: this.canal,
          durationMs: Math.round(
            (Number(process.hrtime.bigint() - startedAt) / 1_000_000) * 100
          ) / 100
        },
        'evento publicado'
      );
    } catch (erro) {
      this.logger.error(
        {
          message: 'event.publish_failed',
          eventType: envelope.type,
          eventId: envelope.eventId,
          correlationId: envelope.correlationId,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao publicar evento'
      );
      throw erro;
    }
  }
}
