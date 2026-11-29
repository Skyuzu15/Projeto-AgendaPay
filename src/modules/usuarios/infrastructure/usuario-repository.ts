import type { Pool, PoolClient } from 'pg';
import { query, withTransaction } from '../../../shared/database/pool.js';
import {
  BancoIndisponivelError,
  ConflitoDeRegraError
} from '../../../shared/errors/concrete-errors.js';
import { EmailJaCadastradoError } from '../domain/errors.js';
import type { PapelUsuario } from '../domain/usuario.js';
import {
  hashSenhaArgon2id,
  verificarSenhaArgon2id,
  type PasswordHasher
} from './password-hasher.js';

export interface UsuarioRow {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  papel: PapelUsuario;
  criado_em: Date;
  atualizado_em: Date;
}

export interface ProfissionalRow {
  id: string;
  usuario_id: string;
  especialidade: string;
  descricao: string;
  valor_hora_centavos: number;
  criado_em: Date;
  atualizado_em: Date;
}

export interface UsuarioAutenticacaoRow extends UsuarioRow {
  profissional_id: string | null;
}

export interface CriarUsuarioRepositoryInput {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  papel: PapelUsuario;
  perfilProfissional?: {
    id: string;
    especialidade: string;
    descricao: string;
    valorHoraCentavos: number;
  };
}

interface ErroPostgres {
  code?: string;
  constraint?: string;
}

export class UsuarioRepository implements PasswordHasher {
  constructor(private readonly pool: Pool) {}

  async hashSenha(senha: string): Promise<string> {
    return hashSenhaArgon2id(senha);
  }

  async verificarSenha(hash: string, senha: string): Promise<boolean> {
    return verificarSenhaArgon2id(hash, senha);
  }

  async buscarPorEmail(email: string): Promise<UsuarioAutenticacaoRow | null> {
    const linhas = await query<UsuarioAutenticacaoRow>(
      this.pool,
      'SELECT u.id, u.nome, u.email, u.senha_hash, u.papel, u.criado_em, u.atualizado_em, p.id AS profissional_id ' +
        'FROM usuarios.usuarios AS u ' +
        'LEFT JOIN usuarios.profissionais AS p ON p.usuario_id = u.id ' +
        'WHERE lower(u.email) = lower($1) ' +
        'LIMIT 1',
      [email]
    );
    return linhas[0] ?? null;
  }

  async buscarPorId(id: string): Promise<UsuarioAutenticacaoRow | null> {
    const linhas = await query<UsuarioAutenticacaoRow>(
      this.pool,
      'SELECT u.id, u.nome, u.email, u.senha_hash, u.papel, u.criado_em, u.atualizado_em, p.id AS profissional_id ' +
        'FROM usuarios.usuarios AS u ' +
        'LEFT JOIN usuarios.profissionais AS p ON p.usuario_id = u.id ' +
        'WHERE u.id = $1 ' +
        'LIMIT 1',
      [id]
    );
    return linhas[0] ?? null;
  }

  async criar(dados: CriarUsuarioRepositoryInput): Promise<UsuarioAutenticacaoRow> {
    try {
      return await withTransaction(this.pool, async (client) => {
        const usuario = await this.criarUsuario(client, dados);
        if (dados.perfilProfissional) {
          await this.criarProfissional(client, {
            ...dados.perfilProfissional,
            usuarioId: dados.id
          });
        }
        return {
          ...usuario,
          profissional_id: dados.perfilProfissional?.id ?? null
        };
      });
    } catch (erro) {
      if (erro instanceof EmailJaCadastradoError) {
        throw erro;
      }
      if (erro instanceof ConflitoDeRegraError) {
        throw erro;
      }
      const postgres = erro as ErroPostgres;
      if (postgres.code === '23505') {
        if (postgres.constraint?.includes('email')) {
          throw new EmailJaCadastradoError();
        }
        throw new ConflitoDeRegraError('conflito de unicidade ao cadastrar usuário');
      }
      throw new BancoIndisponivelError('criar usuário', erro);
    }
  }

  async criarUsuario(
    client: PoolClient,
    dados: CriarUsuarioRepositoryInput
  ): Promise<UsuarioRow> {
    const resultado = await client.query<UsuarioRow>(
      'INSERT INTO usuarios.usuarios (id, nome, email, senha_hash, papel) ' +
        'VALUES ($1, $2, $3, $4, $5) ' +
        'RETURNING id, nome, email, senha_hash, papel, criado_em, atualizado_em',
      [dados.id, dados.nome, dados.email, dados.senhaHash, dados.papel]
    );
    const usuario = resultado.rows[0];
    if (!usuario) {
      throw new BancoIndisponivelError('criar usuário');
    }
    return usuario;
  }

  async criarProfissional(
    client: PoolClient,
    dados: {
      id: string;
      usuarioId: string;
      especialidade: string;
      descricao: string;
      valorHoraCentavos: number;
    }
  ): Promise<ProfissionalRow> {
    const resultado = await client.query<ProfissionalRow>(
      'INSERT INTO usuarios.profissionais ' +
        '(id, usuario_id, especialidade, descricao, valor_hora_centavos) ' +
        'VALUES ($1, $2, $3, $4, $5) ' +
        'RETURNING id, usuario_id, especialidade, descricao, valor_hora_centavos, criado_em, atualizado_em',
      [
        dados.id,
        dados.usuarioId,
        dados.especialidade,
        dados.descricao,
        dados.valorHoraCentavos
      ]
    );
    const profissional = resultado.rows[0];
    if (!profissional) {
      throw new BancoIndisponivelError('criar perfil profissional');
    }
    return profissional;
  }
}
