import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { withContext, type AppLogger } from '../logger/logger.js';

const REQUEST_ID_HEADER = 'x-request-id';
const CORRELATION_ID_HEADER = 'x-correlation-id';
const IDENTIFIER_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function resolveIdentifier(header: string | undefined, fallback: () => string): string {
  if (header && IDENTIFIER_PATTERN.test(header)) {
    return header;
  }
  return fallback();
}

/**
 * Garante um identificador de correlacao por requisicao. O requestId volta na
 * resposta e alimenta todos os logs do ciclo da requisicao.
 */
export function requestContextMiddleware(rootLogger: AppLogger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = resolveIdentifier(
      req.header(REQUEST_ID_HEADER),
      () => randomUUID()
    );
    const correlationId = resolveIdentifier(
      req.header(CORRELATION_ID_HEADER),
      () => requestId
    );

    req.requestId = requestId;
    req.correlationId = correlationId;
    req.log = withContext(rootLogger, { requestId, correlationId });
    res.setHeader('X-Request-Id', requestId);

    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      req.log.info(
        {
          message: 'http.request.completed',
          method: req.method,
          route: req.route?.path ?? req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100
        },
        'requisição concluída'
      );
    });

    next();
  };
}
