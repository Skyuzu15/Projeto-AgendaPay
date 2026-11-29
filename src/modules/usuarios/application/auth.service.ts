import { randomUUID } from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import {
  signAccessToken,
  signRefreshToken,
  type TokenConfig
} from '../../../shared/http/auth.middleware.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import {
  CredenciaisInvalidasError,
  TokenInvalidoError
} from '../domain/errors.js';
import type { PapelUsuario } from '../domain/usuario.js';
import type {
  UsuarioAutenticacaoRow,
  UsuarioRepository
} from '../infrastructure/usuario-repository.js';
import type { PasswordHasher } from '../infrastructure/password-hasher.js';
import type {
  CadastrarUsuarioDto,
  LoginDto,
  RenovarTokenDto
} from './dto/auth.dto.js';

const HASH_SENHA_INEXISTENTE =
  '$argon2id$v=19$m=19456,t=2,p=1$bV7pMhZnUheoeXJhuMrvzA$IU24+wI4sRksIDRBHtjTfvvq/3vNkfJU3f7ZyQ/QziI';

const PAPEIS: readonly PapelUsuario[] = ['CLIENT', 'PROFESSIONAL', 'ADMIN'];

export interface UsuarioPublico {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  professionalId?: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface RespostaAutenticacao {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  usuario: UsuarioPublico;
}

export interface AuthServiceDependencies {
  repository: UsuarioRepository;
  hasher: PasswordHasher;
  tokenConfig: TokenConfig;
  logger?: AppLogger;
}

export class AuthService {
  constructor(private readonly deps: AuthServiceDependencies) {}

  async registrar(dto: CadastrarUsuarioDto): Promise<RespostaAutenticacao> {
    const usuarioId = randomUUID();
    const perfilProfissionalId =
      dto.papel === 'PROFESSIONAL' && dto.perfilProfissional
        ? randomUUID()
        : undefined;

    const senhaHash = await this.deps.hasher.hashSenha(dto.senha);
    const usuario = await this.deps.repository.criar({
      id: usuarioId,
      nome: dto.nome.trim(),
      email: dto.email.trim().toLowerCase(),
      senhaHash,
      papel: dto.papel,
      ...(dto.perfilProfissional && perfilProfissionalId
        ? {
            perfilProfissional: {
              id: perfilProfissionalId,
              especialidade: dto.perfilProfissional.especialidade,
              descricao: dto.perfilProfissional.descricao,
              valorHoraCentavos: dto.perfilProfissional.valorHoraCentavos
            }
          }
        : {})
    });

    this.deps.logger?.info(
      { message: 'auth.user_registered', userId: usuario.id, role: usuario.papel },
      'usuário cadastrado'
    );

    return this.emitirTokens(usuario);
  }

  async autenticar(dto: LoginDto): Promise<RespostaAutenticacao> {
    const usuario = await this.deps.repository.buscarPorEmail(
      dto.email.trim().toLowerCase()
    );

    if (!usuario) {
      await this.verificarHashInexistente(dto.senha);
      throw new CredenciaisInvalidasError();
    }

    let senhaValida = false;
    try {
      senhaValida = await this.deps.hasher.verificarSenha(
        usuario.senha_hash,
        dto.senha
      );
    } catch {
      senhaValida = false;
    }

    if (!senhaValida) {
      throw new CredenciaisInvalidasError();
    }

    this.deps.logger?.info(
      { message: 'auth.login_succeeded', userId: usuario.id },
      'autenticação concluída'
    );
    return this.emitirTokens(usuario);
  }

  async renovarToken(
    entrada: string | RenovarTokenDto
  ): Promise<RespostaAutenticacao> {
    const refreshToken =
      typeof entrada === 'string' ? entrada : entrada.refreshToken;

    let payload: JwtPayload;
    try {
      const decodificado = jwt.verify(
        refreshToken,
        this.deps.tokenConfig.refreshSecret
      );
      if (typeof decodificado === 'string') {
        throw new TokenInvalidoError();
      }
      payload = decodificado;
    } catch (erro) {
      if (erro instanceof TokenInvalidoError) {
        throw erro;
      }
      throw new TokenInvalidoError();
    }

    if (
      payload.type !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      typeof payload['role'] !== 'string' ||
      !PAPEIS.includes(payload['role'] as PapelUsuario)
    ) {
      throw new TokenInvalidoError();
    }

    const usuario = await this.deps.repository.buscarPorId(payload.sub);
    if (!usuario) {
      throw new TokenInvalidoError();
    }

    return this.emitirTokens(usuario);
  }

  async consultarPerfil(usuarioId: string): Promise<UsuarioPublico> {
    const usuario = await this.deps.repository.buscarPorId(usuarioId);
    if (!usuario) {
      throw new TokenInvalidoError();
    }
    return this.paraUsuarioPublico(usuario);
  }

  private emitirTokens(usuario: UsuarioAutenticacaoRow): RespostaAutenticacao {
    const payloadAcesso = {
      sub: usuario.id,
      role: usuario.papel,
      ...(usuario.profissional_id
        ? { professionalId: usuario.profissional_id }
        : {})
    };

    const accessToken = signAccessToken(
      payloadAcesso,
      this.deps.tokenConfig
    );
    const refreshToken = signRefreshToken(
      { sub: usuario.id, role: usuario.papel },
      this.deps.tokenConfig
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.deps.tokenConfig.accessTtlSeconds,
      usuario: this.paraUsuarioPublico(usuario)
    };
  }

  private paraUsuarioPublico(usuario: UsuarioAutenticacaoRow): UsuarioPublico {
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
      ...(usuario.profissional_id
        ? { professionalId: usuario.profissional_id }
        : {}),
      criadoEm: usuario.criado_em.toISOString(),
      atualizadoEm: usuario.atualizado_em.toISOString()
    };
  }

  private async verificarHashInexistente(senha: string): Promise<void> {
    try {
      await this.deps.hasher.verificarSenha(HASH_SENHA_INEXISTENTE, senha);
    } catch {
      // A resposta ao cliente deve ser a mesma tanto para email inexistente
      // quanto para senha incorreta.
    }
  }
}
