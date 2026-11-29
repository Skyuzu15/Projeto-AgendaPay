import type { Pool, PoolClient } from 'pg';
import type { EventEnvelope } from './event-envelope.js';

export interface OutboxRow {
  id: string;
  event_id: string;
  event_type: string;
  aggregate_id: string;
  payload: EventEnvelope;
  publish_attempts: number;
  published_at: Date | null;
  confirmed_at: Date | null;
}

export class OutboxRepository {
  constructor(private readonly pool: Pool) {}

  async enqueue(client: PoolClient, envelope: EventEnvelope): Promise<void> {
    await client.query(
      'INSERT INTO outbox.events (event_id, event_type, aggregate_type, aggregate_id, payload, correlation_id, occurred_at) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (event_id) DO NOTHING',
      [
        envelope.eventId,
        envelope.type,
        envelope.aggregate.type,
        envelope.aggregate.id,
        JSON.stringify(envelope),
        envelope.correlationId,
        envelope.occurredAt
      ]
    );
  }

  async listarPendentes(limite: number): Promise<OutboxRow[]> {
    const resultado = await this.pool.query<OutboxRow>(
      'SELECT id, event_id, event_type, aggregate_id, payload, publish_attempts, published_at, confirmed_at ' +
        'FROM outbox.events WHERE published_at IS NULL ORDER BY occurred_at ASC LIMIT $1',
      [limite]
    );
    return resultado.rows;
  }

  async marcarPublicado(id: string): Promise<void> {
    await this.pool.query(
      'UPDATE outbox.events SET published_at = now(), publish_attempts = publish_attempts + 1, last_error = NULL WHERE id = $1',
      [id]
    );
  }

  async registrarFalhaPublicacao(id: string, erro: string): Promise<void> {
    await this.pool.query(
      'UPDATE outbox.events SET publish_attempts = publish_attempts + 1, last_error = $2 WHERE id = $1',
      [id, erro.slice(0, 500)]
    );
  }

  async marcarConfirmado(eventId: string): Promise<void> {
    await this.pool.query(
      'UPDATE outbox.events SET confirmed_at = now() WHERE event_id = $1 AND confirmed_at IS NULL',
      [eventId]
    );
  }

  async listarSemConfirmacao(janelaMinutos: number, maxRepublicacoes: number): Promise<OutboxRow[]> {
    const resultado = await this.pool.query<OutboxRow>(
      'SELECT id, event_id, event_type, aggregate_id, payload, publish_attempts, published_at, confirmed_at ' +
        'FROM outbox.events ' +
        'WHERE published_at IS NOT NULL AND confirmed_at IS NULL ' +
        'AND published_at < now() - make_interval(mins => $1) ' +
        'AND publish_attempts < $2 ORDER BY published_at ASC LIMIT 100',
      [janelaMinutos, maxRepublicacoes]
    );
    return resultado.rows;
  }
}
