import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { OperacaoNaoPermitidaError } from '../errors/concrete-errors.js';

export type Papel = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

interface TokenPayload {
  sub: string;
  role: Papel;
  professionalId?: string;
  type: 'access' | 'refresh';
}

export interface TokenConfig {
  accessSecret: string;
  accessTtlSeconds: number;
  refreshSecret: string;
  refreshTtlSeconds: number;
}

export function signAccessToken(
  payload: Omit<TokenPayload, 'type'>,
  config: TokenConfig
): string {
  return jwt.sign({ ...payload, type: 'access' }, config.accessSecret, {
    expiresIn: config.accessTtlSeconds
  });
}

export function signRefreshToken(
  payload: Omit<TokenPayload, 'type' | 'professionalId'>,
  config: TokenConfig
): string {
  return jwt.sign({ ...payload, type: 'refresh' }, config.refreshSecret, {
    expiresIn: config.refreshTtlSeconds
  });
}

export function verifyAccessToken(token: string, config: TokenConfig): TokenPayload {
  const decoded = jwt.verify(token, config.accessSecret);
  if (typeof decoded === 'string') {
    throw new OperacaoNaoPermitidaError('token inválido');
  }
  const payload = decoded as TokenPayload;
  if (payload.type !== 'access') {
    throw new OperacaoNaoPermitidaError('tipo de token inválido');
  }
  return payload;
}

export function authenticate(config: TokenConfig) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.header('authorization');
    if (!header || !header.toLowerCase().startsWith('bearer ')) {
      next(new OperacaoNaoPermitidaError('token de acesso ausente'));
      return;
    }
    try {
      const payload = verifyAccessToken(header.slice(7).trim(), config);
      req.auth = {
        userId: payload.sub,
        role: payload.role,
        ...(payload.professionalId ? { professionalId: payload.professionalId } : {})
      };
      next();
    } catch (error) {
      next(new OperacaoNaoPermitidaError('token de acesso inválido ou expirado'));
    }
  };
}

export function authorize(...papeis: Papel[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new OperacaoNaoPermitidaError('usuário não autenticado'));
      return;
    }
    if (!papeis.includes(req.auth.role)) {
      next(
        new OperacaoNaoPermitidaError('perfil sem permissão para a operação', {
          perfisPermitidos: papeis
        })
      );
      return;
    }
    next();
  };
}
