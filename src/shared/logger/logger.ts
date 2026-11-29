import pino, { type Logger } from 'pino';
import type { AppEnv } from '../../config/env.js';

export type AppLogger = Logger;

export interface LogContext {
  requestId?: string;
  correlationId?: string;
  eventId?: string;
}

export function createLogger(env: AppEnv): AppLogger {
  return pino({
    level: env.LOG_LEVEL,
    base: {
      service: 'agendapay-api',
      environment: env.NODE_ENV,
      version: env.APP_VERSION
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label) => ({ level: label })
    }
  });
}

export function withContext(
  logger: AppLogger,
  context: LogContext
): AppLogger {
  const child: Record<string, string> = {};
  if (context.requestId) child.requestId = context.requestId;
  if (context.correlationId) child.correlationId = context.correlationId;
  if (context.eventId) child.eventId = context.eventId;
  return child.requestId || child.correlationId || child.eventId
    ? logger.child(child)
    : logger;
}
