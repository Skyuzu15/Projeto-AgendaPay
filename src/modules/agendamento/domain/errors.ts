import { DomainError } from '../../../shared/errors/base-error.js';

export class ConflitoDeAgendaError extends DomainError {
  readonly code = 'SCHEDULE_CONFLICT';
  readonly statusCode = 409;
  constructor(detalhes: Record<string, unknown>) {
    super('O profissional já possui reserva neste intervalo', detalhes);
  }
}

export class ServicoIndisponivelError extends DomainError {
  readonly code = 'SERVICE_UNAVAILABLE';
  readonly statusCode = 422;
  constructor(detalhes: Record<string, unknown>) {
    super('Serviço indisponível para agendamento', detalhes);
  }
}

export class HorarioInvalidoError extends DomainError {
  readonly code = 'INVALID_SCHEDULE';
  readonly statusCode = 422;
  constructor(detalhes: Record<string, unknown>) {
    super('Horário inválido para o agendamento', detalhes);
  }
}
