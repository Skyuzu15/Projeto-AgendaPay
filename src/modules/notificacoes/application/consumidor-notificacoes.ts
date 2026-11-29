import type { EventEnvelope } from '../../../shared/events/event-envelope.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import type { EventSubscriber } from '../../../shared/events/event-subscriber.js';
import type { InboxRepository } from '../../../shared/events/inbox-repository.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import type { NotificacaoService } from './notificacao.service.js';

export function registrarConsumidorNotificacoes(
  subscriber: EventSubscriber,
  notificacaoService: NotificacaoService,
  inbox: InboxRepository,
  logger: AppLogger
): void {
  const registrarHandler = async (envelope: EventEnvelope): Promise<void> => {
    const resultado = await notificacaoService.processarEvento(envelope, inbox);
    logger.info(
      {
        message: 'notification.event_processed',
        eventId: envelope.eventId,
        eventType: envelope.type,
        consumer: 'notificacoes',
        duplicate: resultado.duplicado,
        created: resultado.notificacoes.length
      },
      resultado.duplicado
        ? 'evento de notificação já consumido'
        : 'evento convertido em notificação'
    );
  };

  subscriber.on(EVENT_NAMES.AGENDAMENTO_CRIADO, registrarHandler, 'notificacoes');
  subscriber.on(EVENT_NAMES.AGENDAMENTO_CANCELADO, registrarHandler, 'notificacoes');
  subscriber.on(EVENT_NAMES.PAGAMENTO_CONFIRMADO, registrarHandler, 'notificacoes');
}
