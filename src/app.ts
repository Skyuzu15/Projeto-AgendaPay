import express, { type Express, type Request, type Response } from 'express';
import type { Pool } from 'pg';
import type { Redis } from 'ioredis';
import type { AppEnv } from './config/env.js';
import type { AppLogger } from './shared/logger/logger.js';
import {
  errorHandlerMiddleware,
  notFoundHandler
} from './shared/http/error-handler.middleware.js';
import { requestContextMiddleware } from './shared/http/request-context.middleware.js';
import type { TokenConfig } from './shared/http/auth.middleware.js';
import { criarRotasAgendamento } from './modules/agendamento/presentation/agendamento.routes.js';
import type { AgendamentoService } from './modules/agendamento/application/agendamento.service.js';
import { criarRotasPagamentos } from './modules/pagamentos/presentation/pagamento.routes.js';
import type { PagamentoService } from './modules/pagamentos/application/pagamento.service.js';
import { criarRotasAuth } from './modules/usuarios/presentation/auth.routes.js';
import type { AuthService } from './modules/usuarios/application/auth.service.js';
import { criarRotasServicos } from './modules/catalogo/presentation/servico.routes.js';
import type { ServicoService } from './modules/catalogo/application/servico.service.js';
import { criarRotasNotificacoes } from './modules/notificacoes/presentation/notificacao.routes.js';
import type { NotificacaoService } from './modules/notificacoes/application/notificacao.service.js';

export interface DependenciasApp {
  env: AppEnv;
  logger: AppLogger;
  pool: Pool;
  redis: Redis;
  tokenConfig: TokenConfig;
  authService: AuthService;
  servicoService: ServicoService;
  agendamentoService: AgendamentoService;
  pagamentoService: PagamentoService;
  notificacaoService: NotificacaoService;
}

export function createApp(deps: DependenciasApp): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));
  app.use(requestContextMiddleware(deps.logger));

  app.get('/health/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'agendapay-api' });
  });

  app.get('/health/ready', async (_req: Request, res: Response) => {
    const verificacoes: Record<string, string> = {};
    let pronto = true;

    try {
      await deps.pool.query('SELECT 1');
      verificacoes['postgresql'] = 'ok';
    } catch {
      verificacoes['postgresql'] = 'falha';
      pronto = false;
    }

    try {
      const resposta = await deps.redis.ping();
      verificacoes['redis'] = resposta === 'PONG' ? 'ok' : 'falha';
      if (resposta !== 'PONG') pronto = false;
    } catch {
      verificacoes['redis'] = 'falha';
      pronto = false;
    }

    res.status(pronto ? 200 : 503).json({
      status: pronto ? 'ready' : 'degraded',
      checks: verificacoes
    });
  });

  const base = deps.env.API_BASE_PATH;
  app.use(base + '/auth', criarRotasAuth(deps.authService, deps.tokenConfig));
  app.use(base, criarRotasServicos(deps.servicoService, deps.tokenConfig));
  app.use(base, criarRotasAgendamento(deps.agendamentoService, deps.tokenConfig));
  app.use(base, criarRotasPagamentos(deps.pagamentoService, deps.tokenConfig));
  app.use(
    base,
    criarRotasNotificacoes(deps.notificacaoService, deps.tokenConfig)
  );

  app.use(notFoundHandler);
  app.use(errorHandlerMiddleware);

  return app;
}
