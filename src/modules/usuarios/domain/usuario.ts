import type { Papel } from '../../../shared/http/auth.middleware.js';
import { PerfilProfissionalInvalidoError } from './errors.js';

export type PapelUsuario = Papel;

export interface PerfilProfissionalProps {
  id: string;
  usuarioId: string;
  especialidade: string;
  descricao: string;
  valorHoraCentavos: number;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface UsuarioProps {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  perfilProfissional?: PerfilProfissionalProps | null;
  criadoEm: Date;
  atualizadoEm: Date;
}

export class Usuario {
  private constructor(private readonly props: UsuarioProps) {}

  static criar(dados: {
    id: string;
    nome: string;
    email: string;
    papel: PapelUsuario;
    perfilProfissional?: PerfilProfissionalProps | null;
    criadoEm?: Date;
    atualizadoEm?: Date;
  }): Usuario {
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();

    if (nome.length < 2) {
      throw new PerfilProfissionalInvalidoError('nome deve ter ao menos dois caracteres');
    }
    if (!email.includes('@')) {
      throw new PerfilProfissionalInvalidoError('email inválido');
    }
    if (dados.papel !== 'PROFESSIONAL' && dados.perfilProfissional) {
      throw new PerfilProfissionalInvalidoError(
        'perfil profissional é permitido somente para PROFESSIONAL'
      );
    }
    if (
      dados.perfilProfissional &&
      dados.perfilProfissional.valorHoraCentavos < 0
    ) {
      throw new PerfilProfissionalInvalidoError(
        'valorHoraCentavos não pode ser negativo'
      );
    }

    const agora = new Date();
    return new Usuario({
      id: dados.id,
      nome,
      email,
      papel: dados.papel,
      ...(dados.perfilProfissional
        ? { perfilProfissional: dados.perfilProfissional }
        : {}),
      criadoEm: dados.criadoEm ?? agora,
      atualizadoEm: dados.atualizadoEm ?? agora
    });
  }

  static restaurar(props: UsuarioProps): Usuario {
    return new Usuario({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get nome(): string {
    return this.props.nome;
  }

  get email(): string {
    return this.props.email;
  }

  get papel(): PapelUsuario {
    return this.props.papel;
  }

  get perfilProfissional(): PerfilProfissionalProps | null {
    return this.props.perfilProfissional ?? null;
  }

  get criadoEm(): Date {
    return this.props.criadoEm;
  }

  get atualizadoEm(): Date {
    return this.props.atualizadoEm;
  }

  toSnapshot(): UsuarioProps {
    return {
      ...this.props,
      ...(this.props.perfilProfissional
        ? { perfilProfissional: { ...this.props.perfilProfissional } }
        : { perfilProfissional: null })
    };
  }
}
