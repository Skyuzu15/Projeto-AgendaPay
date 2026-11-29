import { DomainError } from '../../../shared/errors/base-error.js';

export class PagamentoJaConfirmadoError extends DomainError {
  readonly code = 'PAYMENT_ALREADY_CONFIRMED';
  readonly statusCode = 409;
  constructor(pagamentoId: string) {
    super('O pagamento já está confirmado', { pagamentoId });
  }
}

export class PagamentoNaoEncontradoError extends DomainError {
  readonly code = 'PAYMENT_NOT_FOUND';
  readonly statusCode = 404;
  constructor(pagamentoId: string) {
    super('Pagamento não encontrado', { pagamentoId });
  }
}

export class PagamentoNaoReembolsavelError extends DomainError {
  readonly code = 'PAYMENT_NOT_REFUNDABLE';
  readonly statusCode = 422;
  constructor(pagamentoId: string, status: string) {
    super('Pagamento não está em estado reembolsável', { pagamentoId, status });
  }
}
