import type { Pool } from 'pg';
import type { CacheAside } from '../../../shared/cache/cache-aside.js';
import { cacheKeys } from '../../../shared/cache/cache-keys.js';
import type { EventSubscriber } from '../../../shared/events/event-subscriber.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';

/**
 * Consumidor do contexto de Agendamento: reage ao resultado do pagamento
 * para manter o estado da reserva. A comunicacao acontece por evento, sem
 * acesso direto a tabelas do contexto de Pagamentos.
 *
 * Quando o pagamento falha, a reserva deixa de ocupar o horario do profissional.
 * Por isso o consumidor invalida o cache de disponibilidade do profissional,
 * obtido no proprio UPDATE, para que o horario liberado volte a aparecer sem
 * depender da expiracao por TTL.
 */
export function registrarConsumidorAgendamento(
  subscriber: EventSubscriber,
  pool: Pool,
  cache: CacheAside,
  logger: AppLogger
): void {
  subscriber.on(EVENT_NAMES.PAGAMENTO_CONFIRMADO, async (envelope) => {
    const agendamentoId = String(envelope.payload['agendamentoId'] ?? '');
    await pool.query(
      "UPDATE agendamento.appointments SET status = 'CONFIRMADO', atualizado_em = now() " +
        "WHERE id = $1 AND status = 'AGUARDANDO_PAGAMENTO'",
      [agendamentoId]
    );
    logger.info(
      { message: 'aplicacao.agendamento_confirmado_por_pagamento', agendamentoId },
      'agendamento confirmado após pagamento'
    );
  }, 'agendamento');

  subscriber.on(EVENT_NAMES.PAGAMENTO_FALHOU, async (envelope) => {
    const agendamentoId = String(envelope.payload['agendamentoId'] ?? '');
    const resultado = await pool.query<{ profissional_id: string }>(
      "UPDATE agendamento.appointments SET status = 'FALHO', atualizado_em = now() " +
        "WHERE id = $1 AND status = 'AGUARDANDO_PAGAMENTO' " +
        'RETURNING profissional_id',
      [agendamentoId]
    );
    const profissionalId = resultado.rows[0]?.profissional_id;
    if (profissionalId) {
      await cache.invalidateByPrefix(cacheKeys.disponibilidadePrefixo(profissionalId));
    }
    logger.warn(
      {
        message: 'aplicacao.agendamento_falhou_por_pagamento',
        agendamentoId,
        profissionalId: profissionalId ?? null
      },
      'agendamento marcado como falho após recusa de pagamento'
    );
  }, 'agendamento');
}
