import { Router } from 'express';
import { authenticate, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import type { ServicoService } from '../application/servico.service.js';
import { criarControladorServicos } from './servico.controller.js';

export function criarRotasServicos(
  servicoService: ServicoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorServicos(servicoService);
  const autenticado = authenticate(tokenConfig);

  rotas.get('/services', controlador.listar);
  rotas.get('/services/:serviceId', controlador.consultar);
  rotas.post('/services', autenticado, controlador.criar);
  rotas.patch('/services/:serviceId', autenticado, controlador.alterar);
  rotas.delete('/services/:serviceId', autenticado, controlador.desativar);
  rotas.post(
    '/services/:serviceId/deactivate',
    autenticado,
    controlador.desativar
  );

  return rotas;
}
