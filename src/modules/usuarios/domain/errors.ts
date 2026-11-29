import { ApplicationError, DomainError } from '../../../shared/errors/base-error.js';

export class EmailJaCadastradoError extends DomainError {
  readonly code = 'EMAIL_ALREADY_REGISTERED';
  readonly statusCode = 409;

  constructor() {
    super('Já existe um usuário cadastrado com este email', {
      campo: 'email'
    });
  }
}

export class CredenciaisInvalidasError extends ApplicationError {
  readonly code = 'INVALID_CREDENTIALS';
  readonly statusCode = 401;

  constructor() {
    super('Credenciais inválidas');
  }
}

export class TokenInvalidoError extends ApplicationError {
  readonly code = 'INVALID_TOKEN';
  readonly statusCode = 401;

  constructor() {
    super('Token de refresh inválido ou expirado');
  }
}

export class PerfilProfissionalInvalidoError extends DomainError {
  readonly code = 'INVALID_PROFESSIONAL_PROFILE';
  readonly statusCode = 422;

  constructor(motivo: string) {
    super('Perfil profissional inválido: ' + motivo, { motivo });
  }
}
