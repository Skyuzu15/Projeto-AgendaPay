import type { Request } from 'express';

declare module 'express-serve-static-core' {
  interface Request {
    requestId: string;
    correlationId: string;
    auth?: {
      userId: string;
      role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
      professionalId?: string;
    };
    log: import('pino').Logger;
  }
}

export type RequestWithContext = Request;
