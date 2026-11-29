import type { EventEnvelope } from '../../../shared/events/event-envelope.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import type { EventSubscriber } from '../../../shared/events/event-subscriber.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import type { PagamentoService } from './pagamento.service.js';

/**
 * Consumidor do contexto de Pagamentos: reage ao agendamento criado para
 * iniciar a tentativa de pagamento. A operacao e idempotente: quando ja existe
 * pagamento ativo para o agendamento, o servico retoma o pagamento existente
 * em vez de criar um segundo.
 */
export function registrarConsumidorPagamentos(
  subscriber: EventSubscriber,
  pagamentoService: PagamentoService,
  logger: AppLogger
): void {
  const registrarHandler = async (envelope: EventEnvelope): Promise<void> => {
    const agendamentoId = String(envelope.payload['agendamentoId'] ?? '');
    if (!agendamentoId) {
      logger.warn(
        {
          message: 'payment.trigger_skipped',
          eventId: envelope.eventId,
          correlationId: envelope.correlationId
        },
        'evento de agendamento sem identificador de agendamento'
      );
      return;
    }

    const pagamento = await pagamentoService.iniciarPorAgendamento(
      agendamentoId,
      envelope.correlationId
    );

    logger.info(
      {
        message: 'payment.triggered_by_agendamento',
        eventId: envelope.eventId,
        correlationId: envelope.correlationId,
        agendamentoId,
        pagamentoId: pagamento?.id ?? null,
        status: pagamento?.status ?? null
      },
      'tentativa de pagamento iniciada a partir do agendamento criado'
    );
  };

  subscriber.on(EVENT_NAMES.AGENDAMENTO_CRIADO, registrarHandler, 'pagamentos');
}
