import {
  ApplicationError,
  DomainError,
  InfrastructureError
} from './base-error.js';

export class RecursoNaoEncontradoError extends DomainError {
  readonly code = 'RESOURCE_NOT_FOUND';
  readonly statusCode = 404;
  constructor(recurso: string, id: string) {
    super(recurso + ' não encontrado', { recurso, id });
  }
}

export class ConflitoDeRegraError extends DomainError {
  readonly code = 'DOMAIN_RULE_VIOLATION';
  readonly statusCode = 422;
  constructor(regra: string, details: Record<string, unknown> = {}) {
    super('Regra de domínio violada: ' + regra, { regra, ...details });
  }
}

export class TransicaoDeEstadoInvalidaError extends DomainError {
  readonly code = 'INVALID_STATE_TRANSITION';
  readonly statusCode = 409;
  constructor(de: string, para: string) {
    super('Transição de estado inválida', { de, para });
  }
}

export class OperacaoNaoPermitidaError extends ApplicationError {
  readonly code = 'OPERATION_NOT_ALLOWED';
  readonly statusCode = 403;
  constructor(motivo: string, details: Record<string, unknown> = {}) {
    super('Operação não permitida: ' + motivo, { motivo, ...details });
  }
}

export class IdempotenciaConflitanteError extends ApplicationError {
  readonly code = 'IDEMPOTENCY_CONFLICT';
  readonly statusCode = 409;
  constructor(chave: string) {
    super('A chave de idempotência já foi usada com outro conteúdo', { chave });
  }
}

export class EntradaInvalidaError extends ApplicationError {
  readonly code = 'VALIDATION_ERROR';
  readonly statusCode = 400;
  constructor(detalhes: Record<string, unknown>) {
    super('Requisição inválida', detalhes);
  }
}

export class BancoIndisponivelError extends InfrastructureError {
  readonly code = 'DATABASE_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(operacao: string, cause?: unknown) {
    super('Banco de dados indisponível', { operacao }, { cause });
  }
}

export class CacheIndisponivelError extends InfrastructureError {
  readonly code = 'CACHE_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(operacao: string, cause?: unknown) {
    super('Cache indisponível', { operacao }, { cause });
  }
}

export class GatewayIndisponivelError extends InfrastructureError {
  readonly code = 'PAYMENT_PROVIDER_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(detalhes: Record<string, unknown> = {}, cause?: unknown) {
    super('Provedor de pagamento indisponível', { retryable: true, ...detalhes }, { cause });
  }
}

export class PublicadorDeEventosIndisponivelError extends InfrastructureError {
  readonly code = 'EVENT_BROKER_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(operacao: string, cause?: unknown) {
    super('Broker de eventos indisponível', { operacao }, { cause });
  }
}
