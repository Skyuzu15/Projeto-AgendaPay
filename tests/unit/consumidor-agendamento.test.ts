import { describe, expect, it } from 'vitest';
import { registrarConsumidorAgendamento } from '../../src/modules/agendamento/application/consumidores-agendamento.js';
import { EVENT_NAMES } from '../../src/shared/events/event-names.js';
import type { EventEnvelope } from '../../src/shared/events/event-envelope.js';

type Handler = (envelope: EventEnvelope) => Promise<void>;

function assinanteFalso() {
  const handlers = new Map<string, Handler>();
  const assinante = {
    on: (tipo: string, handler: Handler) => {
      handlers.set(tipo, handler);
    }
  };
  return { assinante, handlers };
}

function envelope(tipo: string, payload: Record<string, unknown>): EventEnvelope {
  return {
    eventId: 'event-1',
    occurredAt: '2026-03-10T13:00:00.000Z',
    schemaVersion: 1,
    correlationId: 'corr-1',
    type: tipo,
    aggregate: { id: 'agendamento-1', type: 'Agendamento' },
    payload
  } as EventEnvelope;
}

function poolFalso(linhas: { profissional_id: string }[]) {
  const consultas: string[] = [];
  const pool = {
    query: async (texto: string) => {
      consultas.push(texto);
      return { rows: linhas, rowCount: linhas.length };
    }
  };
  return { pool: pool as never, consultas };
}

function cacheFalso() {
  const prefixos: string[] = [];
  const cache = {
    invalidateByPrefix: async (prefixo: string) => {
      prefixos.push(prefixo);
      return 1;
    }
  };
  return { cache: cache as never, prefixos };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
    debug: () => undefined
  } as never;
}

describe('consumidor do contexto de Agendamento', () => {
  it('invalida o cache de disponibilidade quando o pagamento falha', async () => {
    const { assinante, handlers } = assinanteFalso();
    const { pool } = poolFalso([{ profissional_id: 'profissional-1' }]);
    const { cache, prefixos } = cacheFalso();

    registrarConsumidorAgendamento(assinante as never, pool, cache, loggerFalso());

    const handler = handlers.get(EVENT_NAMES.PAGAMENTO_FALHOU);
    expect(handler).toBeDefined();

    await handler?.(envelope(EVENT_NAMES.PAGAMENTO_FALHOU, { agendamentoId: 'agendamento-1' }));

    expect(prefixos).toEqual(['agenda:v1:disponibilidade:profissional-1:']);
  });

  it('nao invalida o cache quando o pagamento e confirmado', async () => {
    const { assinante, handlers } = assinanteFalso();
    const { pool } = poolFalso([{ profissional_id: 'profissional-1' }]);
    const { cache, prefixos } = cacheFalso();

    registrarConsumidorAgendamento(assinante as never, pool, cache, loggerFalso());

    const handler = handlers.get(EVENT_NAMES.PAGAMENTO_CONFIRMADO);
    expect(handler).toBeDefined();

    await handler?.(envelope(EVENT_NAMES.PAGAMENTO_CONFIRMADO, { agendamentoId: 'agendamento-1' }));

    expect(prefixos).toHaveLength(0);
  });

  it('nao invalida o cache quando o agendamento nao estava aguardando pagamento', async () => {
    const { assinante, handlers } = assinanteFalso();
    const { pool } = poolFalso([]);
    const { cache, prefixos } = cacheFalso();

    registrarConsumidorAgendamento(assinante as never, pool, cache, loggerFalso());

    const handler = handlers.get(EVENT_NAMES.PAGAMENTO_FALHOU);

    await handler?.(envelope(EVENT_NAMES.PAGAMENTO_FALHOU, { agendamentoId: 'agendamento-1' }));

    expect(prefixos).toHaveLength(0);
  });
});
