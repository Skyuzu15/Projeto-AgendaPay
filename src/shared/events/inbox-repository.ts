import type { PoolClient } from 'pg';

export type InboxOutcome = 'processado' | 'duplicado' | 'erro';

export class InboxRepository {
  async jaProcessado(
    client: PoolClient,
    consumidor: string,
    eventId: string
  ): Promise<boolean> {
    const resultado = await client.query<{ processado: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM inbox.consumidores WHERE consumidor = $1 AND event_id = $2) AS processado',
      [consumidor, eventId]
    );
    return resultado.rows[0]?.processado === true;
  }

  async registrar(
    client: PoolClient,
    consumidor: string,
    eventId: string,
    eventType: string,
    outcome: InboxOutcome,
    detalhe?: string
  ): Promise<void> {
    await client.query(
      'INSERT INTO inbox.consumidores (consumidor, event_id, event_type, outcome, detalhe, processed_at) ' +
        'VALUES ($1, $2, $3, $4, $5, now()) ' +
        'ON CONFLICT (consumidor, event_id) DO UPDATE SET outcome = EXCLUDED.outcome, detalhe = EXCLUDED.detalhe, processed_at = now()',
      [consumidor, eventId, eventType, outcome, detalhe ?? null]
    );
  }
}
