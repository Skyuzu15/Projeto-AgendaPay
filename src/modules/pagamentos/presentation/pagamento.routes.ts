import { Router } from 'express';
import { authenticate, authorize, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import { criarControladorPagamento } from './pagamento.controller.js';
import type { PagamentoService } from '../application/pagamento.service.js';

export function criarRotasPagamentos(
  service: PagamentoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorPagamento(service);
  const autenticado = authenticate(tokenConfig);

  rotas.get('/payments', autenticado, controlador.listar);
  rotas.post('/payments', autenticado, controlador.criar);
  rotas.get('/payments/:paymentId', autenticado, controlador.consultar);
  rotas.post(
    '/payments/:paymentId/refund',
    autenticado,
    authorize('ADMIN'),
    controlador.reembolsar
  );

  return rotas;
}
