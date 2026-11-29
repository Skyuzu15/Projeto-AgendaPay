export type ErrorCategory = 'dominio' | 'aplicacao' | 'infraestrutura';

export interface ErrorDetails {
  [chave: string]: unknown;
}

export abstract class BaseError extends Error {
  abstract readonly category: ErrorCategory;
  abstract readonly code: string;
  abstract readonly statusCode: number;
  readonly details: ErrorDetails;
  readonly expose: boolean;

  constructor(
    message: string,
    details: ErrorDetails = {},
    expose = true,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = new.target.name;
    this.details = details;
    this.expose = expose;
  }
}

/**
 * Erro de regra de negocio do dominio. Nao depende de tecnologia e pode ser
 * traduzido diretamente para o cliente sem vazar detalhe interno.
 */
export abstract class DomainError extends BaseError {
  override readonly category = 'dominio' as const;
  override readonly expose = true;
}

/**
 * Erro de regra da camada de aplicacao, como operacao nao permitida ou
 * conflito de idempotencia. Ainda e seguro expor ao cliente.
 */
export abstract class ApplicationError extends BaseError {
  override readonly category = 'aplicacao' as const;
  override readonly expose = true;
}

/**
 * Erro de infraestrutura (banco, cache, fila, gateway). A mensagem interna nao
 * e exposta ao cliente; o log interno preserva causa e pilha.
 */
export abstract class InfrastructureError extends BaseError {
  override readonly category = 'infraestrutura' as const;
  override readonly expose = false;

  constructor(
    message: string,
    details: ErrorDetails = {},
    options?: { cause?: unknown }
  ) {
    super(message, details, false, options);
  }
}
