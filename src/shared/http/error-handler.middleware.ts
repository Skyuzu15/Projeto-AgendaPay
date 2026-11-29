import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { BaseError } from '../errors/base-error.js';
import { EntradaInvalidaError } from '../errors/concrete-errors.js';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details: Record<string, unknown>;
    correlationId: string;
  };
}

const MENSAGEM_PADRAO_INFRA = 'Indisponibilidade temporária do serviço';
const MENSAGEM_PADRAO = 'Não foi possível processar a requisição';

export function notFoundHandler(req: Request, res: Response): void {
  const envelope: ErrorEnvelope = {
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'Rota não encontrada',
      details: { method: req.method, path: req.path },
      correlationId: req.correlationId
    }
  };
  res.status(404).json(envelope);
}

/**
 * Tratamento centralizado de erros. A distincao entre dominio, aplicacao e
 * infraestrutura define a mensagem devolvida e o nivel do log; detalhes de
 * infraestrutura nunca vazam para o cliente.
 */
export function errorHandlerMiddleware(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return;
  }

  const log = req.log ?? req.app?.get('logger');

  if (error instanceof ZodError) {
    const detalhes = error.issues.map((issue) => ({
      campo: issue.path.join('.') || '(raiz)',
      mensagem: issue.message
    }));
    const erro = new EntradaInvalidaError({ campos: detalhes });
    log?.warn({ message: 'request.rejected', code: erro.code }, erro.message);
    res.status(erro.statusCode).json({
      error: {
        code: erro.code,
        message: erro.message,
        details: erro.details,
        correlationId: req.correlationId
      }
    });
    return;
  }

  if (error instanceof BaseError) {
    const payload: ErrorEnvelope = {
      error: {
        code: error.code,
        message: error.expose ? error.message : MENSAGEM_PADRAO_INFRA,
        details: error.expose ? error.details : {},
        correlationId: req.correlationId
      }
    };

    if (error.category === 'infraestrutura') {
      log?.error(
        {
          message: 'request.failed',
          category: error.category,
          code: error.code,
          cause: error.cause instanceof Error ? error.cause.message : undefined,
          stack: error.stack
        },
        error.message
      );
    } else {
      log?.warn(
        { message: 'request.rejected', category: error.category, code: error.code },
        error.message
      );
    }

    res.status(error.statusCode).json(payload);
    return;
  }

  log?.error(
    {
      message: 'request.unhandled_error',
      stack: error instanceof Error ? error.stack : undefined
    },
    MENSAGEM_PADRAO
  );

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: MENSAGEM_PADRAO,
      details: {},
      correlationId: req.correlationId
    }
  });
}
