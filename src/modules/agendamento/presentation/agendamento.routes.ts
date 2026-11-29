import { Router } from 'express';
import { authenticate, authorize, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import { criarControladorAgendamento } from './agendamento.controller.js';
import type { AgendamentoService } from '../application/agendamento.service.js';

export function criarRotasAgendamento(
  service: AgendamentoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorAgendamento(service);
  const autenticado = authenticate(tokenConfig);

  rotas.get('/appointments', autenticado, controlador.listar);
  rotas.post('/appointments', autenticado, controlador.criar);
  rotas.get('/appointments/:appointmentId', autenticado, controlador.consultar);
  rotas.post(
    '/appointments/:appointmentId/cancel',
    autenticado,
    controlador.cancelar
  );
  rotas.get(
    '/professionals/:professionalId/availability',
    autenticado,
    controlador.disponibilidade
  );

  return rotas;
}

export { authorize };
