import 'dotenv/config';
import { createPool } from './shared/database/pool.js';
import { createRedisClients } from './shared/cache/redis-client.js';
import { CacheAside } from './shared/cache/cache-aside.js';
import { createLogger } from './shared/logger/logger.js';
import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import { EventPublisher } from './shared/events/event-publisher.js';
import { EventSubscriber } from './shared/events/event-subscriber.js';
import { InboxRepository } from './shared/events/inbox-repository.js';
import { OutboxRepository } from './shared/events/outbox-repository.js';
import { EventRelay } from './workers/event-relay.js';
import { CircuitBreaker } from './shared/resilience/circuit-breaker.js';
import { AgendamentoRepository } from './modules/agendamento/infrastructure/agendamento-repository.js';
import { AgendamentoService } from './modules/agendamento/application/agendamento.service.js';
import { registrarConsumidorAgendamento } from './modules/agendamento/application/consumidores-agendamento.js';
import { PagamentoRepository } from './modules/pagamentos/infrastructure/pagamento-repository.js';
import { PagamentoService } from './modules/pagamentos/application/pagamento.service.js';
import { registrarConsumidorPagamentos } from './modules/pagamentos/application/consumidor-pagamentos.js';
import { GatewaySimulado } from './modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';
import { GatewayResiliente } from './modules/pagamentos/infrastructure/gateway/gateway-resiliente.js';
import { UsuarioRepository } from './modules/usuarios/infrastructure/usuario-repository.js';
import { AuthService } from './modules/usuarios/application/auth.service.js';
import { UsuarioService } from './modules/usuarios/application/usuario.service.js';
import { ServicoRepository } from './modules/catalogo/infrastructure/servico-repository.js';
import { ServicoService } from './modules/catalogo/application/servico.service.js';
import { NotificacaoRepository } from './modules/notificacoes/infrastructure/notificacao-repository.js';
import { NotificacaoService } from './modules/notificacoes/application/notificacao.service.js';
import { registrarConsumidorNotificacoes } from './modules/notificacoes/application/consumidor-notificacoes.js';

const env = loadEnv();
const logger = createLogger(env);

const pool = createPool(env.DATABASE_URL, env.DATABASE_POOL_MAX);
const { cliente: redis, publisher: redisPublisher, subscriber: redisSubscriber } =
  createRedisClients(env.REDIS_URL, logger);

const cache = new CacheAside(
  redis,
  logger,
  env.CACHE_TTL_SECONDS,
  env.CACHE_ENABLED
);
const outbox = new OutboxRepository(pool);
const inbox = new InboxRepository();

const tokenConfig = {
  accessSecret: env.JWT_ACCESS_SECRET,
  accessTtlSeconds: env.JWT_ACCESS_TTL_SECONDS,
  refreshSecret: env.JWT_REFRESH_SECRET,
  refreshTtlSeconds: env.JWT_REFRESH_TTL_SECONDS
};

const usuarioRepository = new UsuarioRepository(pool);
const authService = new AuthService({
  repository: usuarioRepository,
  hasher: usuarioRepository,
  tokenConfig
});
const usuarioService = new UsuarioService({ repository: usuarioRepository });

const servicoRepository = new ServicoRepository(pool);
const servicoService = new ServicoService({
  repository: servicoRepository,
  cache,
  ttlCatalogoSegundos: env.CACHE_TTL_CATALOGO_SECONDS
});

const agendamentoRepository = new AgendamentoRepository(pool);
const agendamentoService = new AgendamentoService({
  pool,
  repositorio: agendamentoRepository,
  outbox,
  cache,
  logger,
  ttlAgendaSegundos: env.CACHE_TTL_AGENDA_SECONDS
});

const pagamentoRepository = new PagamentoRepository(pool);
const circuitBreaker = new CircuitBreaker({
  failureThresholdPercent: env.CIRCUIT_BREAKER_FAILURE_THRESHOLD,
  windowMs: env.CIRCUIT_BREAKER_WINDOW_MS,
  openMs: env.CIRCUIT_BREAKER_OPEN_MS,
  halfOpenCalls: env.CIRCUIT_BREAKER_HALF_OPEN_CALLS,
  minimumCalls: 20
});
const gateway = new GatewayResiliente(
  new GatewaySimulado(),
  {
    timeoutMs: env.GATEWAY_TIMEOUT_MS,
    maxAttempts: env.GATEWAY_MAX_ATTEMPTS,
    baseDelayMs: env.GATEWAY_RETRY_BASE_DELAY_MS,
    circuitBreaker
  },
  logger
);
const pagamentoService = new PagamentoService({
  pool,
  repositorio: pagamentoRepository,
  outbox,
  gateway,
  logger
});

const notificacaoRepository = new NotificacaoRepository(pool);
const notificacaoService = new NotificacaoService({
  repository: notificacaoRepository
});

const publisher = new EventPublisher(redisPublisher, logger, env.EVENTS_CHANNEL);
const subscriber = new EventSubscriber(redisSubscriber, logger, env.EVENTS_CHANNEL);

registrarConsumidorAgendamento(subscriber, pool, cache, logger);
registrarConsumidorPagamentos(subscriber, pagamentoService, logger);
registrarConsumidorNotificacoes(subscriber, notificacaoService, inbox, logger);

const relay = new EventRelay(
  { pool, outbox, publisher, logger },
  {
    pollIntervalMs: env.OUTBOX_POLL_INTERVAL_MS,
    batchSize: env.OUTBOX_BATCH_SIZE,
    reconciliationIntervalMs: env.RECONCILIATION_INTERVAL_MS,
    reconciliationMaxRepublishes: env.RECONCILIATION_MAX_REPUBLISHES,
    janelaConfirmacaoMinutos: 15
  }
);

const app = createApp({
  env,
  logger,
  pool,
  redis,
  tokenConfig,
  authService,
  servicoService,
  agendamentoService,
  pagamentoService,
  notificacaoService
});

const servidor = app.listen(env.PORT, () => {
  logger.info(
    { message: 'server.started', port: env.PORT, basePath: env.API_BASE_PATH },
    'API iniciada'
  );
  relay.start();
  void subscriber.start({
    consumidor: 'agendapay',
    aoConfirmar: async (envelope) => {
      await outbox.marcarConfirmado(envelope.eventId);
    }
  });
});

async function encerrar(sinal: string): Promise<void> {
  logger.info({ message: 'server.stopping', sinal }, 'encerrando a aplicação');
  relay.stop();
  servidor.close();
  await subscriber.stop().catch(() => undefined);
  await redis.quit().catch(() => undefined);
  await redisPublisher.quit().catch(() => undefined);
  await redisSubscriber.quit().catch(() => undefined);
  await pool.end().catch(() => undefined);
  process.exit(0);
}

process.on('SIGTERM', () => void encerrar('SIGTERM'));
process.on('SIGINT', () => void encerrar('SIGINT'));
