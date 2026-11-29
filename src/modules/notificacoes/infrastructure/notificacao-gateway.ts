import type { AppLogger } from '../../../shared/logger/logger.js';
import type { Notificacao } from '../domain/notificacao.js';

export interface NotificacaoGateway {
  enviar(notificacao: Notificacao): Promise<void>;
}

export class NotificacaoGatewaySimulado implements NotificacaoGateway {
  constructor(private readonly logger: AppLogger) {}

  async enviar(notificacao: Notificacao): Promise<void> {
    this.logger.info(
      {
        message: 'notification.gateway_simulated',
        notificationId: notificacao.id,
        userId: notificacao.usuarioId,
        channel: notificacao.canal
      },
      'notificação entregue ao gateway simulado'
    );
  }
}
