import { describe, expect, it } from 'vitest';
import {
  CANONICAL_EVENT_NAMES,
  EVENT_NAMES,
  isCanonicalEventName
} from '../../src/shared/events/event-names.js';
import {
  buildEnvelope,
  parseEnvelope
} from '../../src/shared/events/event-envelope.js';

describe('Eventos canonicos', () => {
  it('mantem exatamente o catalogo combinado na arquitetura', () => {
    expect([...CANONICAL_EVENT_NAMES].sort()).toEqual(
      [
        'agendamento.cancelado',
        'agendamento.criado',
        'pagamento.confirmado',
        'pagamento.falhou',
        'pagamento.reembolsado'
      ].sort()
    );
  });

  it('rejeita eventos fora do catalogo', () => {
    expect(isCanonicalEventName('pagamento.estornado')).toBe(false);
    expect(isCanonicalEventName(EVENT_NAMES.PAGAMENTO_FALHOU)).toBe(true);
  });

  it('monta e valida o envelope do evento', () => {
    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: { agendamentoId: 'agendamento-1', valorCentavos: 1000 }
    });

    expect(envelope.schemaVersion).toBe(1);
    expect(envelope.type).toBe('agendamento.criado');
    expect(parseEnvelope(JSON.stringify(envelope))?.eventId).toBe(envelope.eventId);
  });

  it('descarta envelope com tipo desconhecido', () => {
    const invalido = {
      eventId: 'evento-1',
      occurredAt: new Date().toISOString(),
      schemaVersion: 1,
      correlationId: 'correlacao-1',
      type: 'evento.desconhecido',
      aggregate: { id: 'x', type: 'y' },
      payload: {}
    };
    expect(parseEnvelope(JSON.stringify(invalido))).toBeNull();
    expect(parseEnvelope('nao-e-json')).toBeNull();
  });
});
