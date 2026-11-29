import { describe, expect, it, vi } from 'vitest';
import { registrarConsumidorPagamentos } from '../../src/modules/pagamentos/application/consumidor-pagamentos.js';
import { EVENT_NAMES } from '../../src/shared/events/event-names.js';
import { buildEnvelope } from '../../src/shared/events/event-envelope.js';
import type { EventHandler, EventSubscriber } from '../../src/shared/events/event-subscriber.js';
import type { AppLogger } from '../../src/shared/logger/logger.js';

function subscriberFalso() {
  const registros: { tipo: string; handler: EventHandler; consumidor: string }[] = [];
  const subscriber = {
    on: (tipo: string, handler: EventHandler, consumidor = 'agendapay') => {
      registros.push({ tipo, handler, consumidor });
    }
  } as unknown as EventSubscriber;
  return { subscriber, registros };
}

interface LoggerEspiao {
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
  debug: ReturnType<typeof vi.fn>;
}

function loggerFalso(): LoggerEspiao {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
}

describe('consumidor de Pagamentos', () => {
  it('registra o handler de agendamento.criado para o contexto de pagamentos', () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const servico = {
      iniciarPorAgendamento: vi.fn(async () => null)
    } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    expect(registros).toHaveLength(1);
    expect(registros[0]?.tipo).toBe(EVENT_NAMES.AGENDAMENTO_CRIADO);
    expect(registros[0]?.consumidor).toBe('pagamentos');
  });

  it('inicia o pagamento do agendamento e registra log estruturado', async () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const iniciarPorAgendamento = vi.fn(async () => ({
      id: 'pagamento-1',
      status: 'CONFIRMADO'
    }));
    const servico = { iniciarPorAgendamento } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: { agendamentoId: 'agendamento-1' }
    });

    await registros[0]?.handler(envelope);

    expect(iniciarPorAgendamento).toHaveBeenCalledTimes(1);
    expect(iniciarPorAgendamento).toHaveBeenCalledWith('agendamento-1', 'correlacao-1');

    const registrado = logger.info.mock.calls.map((argumentos) => argumentos[0]);
    const chamada = registrado.find(
      (dados) => (dados as { message?: string }).message === 'payment.triggered_by_agendamento'
    );
    expect(chamada).toBeDefined();
    expect((chamada as { pagamentoId?: string }).pagamentoId).toBe('pagamento-1');
  });

  it('e idempotente quando o mesmo evento chega duas vezes', async () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const pagamentoExistente = { id: 'pagamento-1', status: 'CONFIRMADO' };
    const iniciarPorAgendamento = vi.fn(async () => pagamentoExistente);
    const servico = { iniciarPorAgendamento } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: { agendamentoId: 'agendamento-1' }
    });

    await registros[0]?.handler(envelope);
    await registros[0]?.handler(envelope);

    expect(iniciarPorAgendamento).toHaveBeenCalledTimes(2);
    expect(iniciarPorAgendamento).toHaveBeenLastCalledWith('agendamento-1', 'correlacao-1');
  });

  it('ignora evento sem identificador de agendamento', async () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const iniciarPorAgendamento = vi.fn(async () => null);
    const servico = { iniciarPorAgendamento } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: {}
    });

    await registros[0]?.handler(envelope);

    expect(iniciarPorAgendamento).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalled();
  });
});
