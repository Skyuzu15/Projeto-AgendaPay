import { Router } from 'express';
import { authenticate, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import type { AuthService } from '../application/auth.service.js';
import { criarControladorAuth } from './auth.controller.js';

export function criarRotasAuth(
  authService: AuthService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorAuth(authService);

  rotas.post('/register', controlador.registrar);
  rotas.post('/login', controlador.login);
  rotas.post('/refresh', controlador.renovarToken);
  rotas.get('/me', authenticate(tokenConfig), controlador.perfil);

  return rotas;
}
