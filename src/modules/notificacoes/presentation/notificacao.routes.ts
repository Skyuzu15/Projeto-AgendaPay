import { Router } from 'express';
import { authenticate, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import type { NotificacaoService } from '../application/notificacao.service.js';
import { criarControladorNotificacoes } from './notificacao.controller.js';

export function criarRotasNotificacoes(
  notificacaoService: NotificacaoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorNotificacoes(notificacaoService);
  const autenticado = authenticate(tokenConfig);

  rotas.post('/notifications', autenticado, controlador.registrar);
  rotas.get('/notifications', autenticado, controlador.listar);
  rotas.patch(
    '/notifications/:notificationId/read',
    autenticado,
    controlador.marcarComoLida
  );

  return rotas;
}
