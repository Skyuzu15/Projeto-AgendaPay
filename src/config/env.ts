import { z } from 'zod';

const booleanFlag = z
  .enum(['true', 'false'])
  .default('true')
  .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_VERSION: z.string().default('0.1.0'),
  PORT: z.coerce.number().int().positive().default(8080),
  API_BASE_PATH: z.string().startsWith('/').default('/api/v1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z
    .string()
    .default('postgres://agendapay:agendapay@localhost:5432/agendapay'),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  CACHE_ENABLED: booleanFlag,
  CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(120),
  CACHE_TTL_CATALOGO_SECONDS: z.coerce.number().int().positive().default(300),
  CACHE_TTL_PROFISSIONAIS_SECONDS: z.coerce.number().int().positive().default(600),
  CACHE_TTL_AGENDA_SECONDS: z.coerce.number().int().positive().default(60),
  EVENTS_CHANNEL: z.string().default('agendapay.eventos'),
  OUTBOX_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(2000),
  OUTBOX_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  RECONCILIATION_INTERVAL_MS: z.coerce.number().int().positive().default(300000),
  RECONCILIATION_MAX_REPUBLISHES: z.coerce.number().int().positive().default(3),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('segredo-de-desenvolvimento-acesso'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('segredo-de-desenvolvimento-refresh'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(1209600),
  GATEWAY_TIMEOUT_MS: z.coerce.number().int().positive().default(500),
  GATEWAY_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),
  GATEWAY_RETRY_BASE_DELAY_MS: z.coerce.number().int().positive().default(100),
  CIRCUIT_BREAKER_FAILURE_THRESHOLD: z.coerce.number().int().positive().default(50),
  CIRCUIT_BREAKER_WINDOW_MS: z.coerce.number().int().positive().default(30000),
  CIRCUIT_BREAKER_OPEN_MS: z.coerce.number().int().positive().default(30000),
  CIRCUIT_BREAKER_HALF_OPEN_CALLS: z.coerce.number().int().positive().default(3)
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const resumo = parsed.error.issues
      .map((issue) => issue.path.join('.') + ': ' + issue.message)
      .join('; ');
    throw new Error('Configuração de ambiente inválida: ' + resumo);
  }
  return parsed.data;
}
