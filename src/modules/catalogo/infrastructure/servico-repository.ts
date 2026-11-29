import type { Pool } from 'pg';
import { query, withTransaction } from '../../../shared/database/pool.js';
import { BancoIndisponivelError } from '../../../shared/errors/concrete-errors.js';

export interface ServicoRow {
  id: string;
  profissional_id: string;
  nome: string;
  descricao: string;
  preco_centavos: number;
  duracao_minutos: number;
  ativo: boolean;
  criado_em: Date;
  atualizado_em: Date;
}

export interface ServicoPaginado {
  itens: ServicoRow[];
  total: number;
}

export interface FiltrosServicos {
  pagina: number;
  tamanho: number;
  profissionalId?: string;
  ativo?: boolean;
}

export interface AtualizarServicoRepositoryInput {
  nome?: string;
  descricao?: string;
  precoCentavos?: number;
  duracaoMinutos?: number;
  ativo?: boolean;
}

export class ServicoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(dados: {
    id: string;
    profissionalId: string;
    nome: string;
    descricao: string;
    precoCentavos: number;
    duracaoMinutos: number;
    ativo: boolean;
  }): Promise<ServicoRow> {
    return withTransaction(this.pool, async (client) => {
      const resultado = await client.query<ServicoRow>(
        'INSERT INTO catalogo.servicos ' +
          '(id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo) ' +
          'VALUES ($1, $2, $3, $4, $5, $6, $7) ' +
          'RETURNING id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em',
        [
          dados.id,
          dados.profissionalId,
          dados.nome,
          dados.descricao,
          dados.precoCentavos,
          dados.duracaoMinutos,
          dados.ativo
        ]
      );
      const servico = resultado.rows[0];
      if (!servico) {
        throw new BancoIndisponivelError('criar serviço');
      }
      return servico;
    });
  }

  async consultarPorId(id: string): Promise<ServicoRow | null> {
    const linhas = await query<ServicoRow>(
      this.pool,
      'SELECT id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em ' +
        'FROM catalogo.servicos WHERE id = $1 LIMIT 1',
      [id]
    );
    return linhas[0] ?? null;
  }

  async listar(filtros: FiltrosServicos): Promise<ServicoPaginado> {
    const condicoes: string[] = [];
    const valores: unknown[] = [];

    if (filtros.profissionalId) {
      valores.push(filtros.profissionalId);
      condicoes.push('profissional_id = $' + valores.length);
    }
    if (filtros.ativo !== undefined) {
      valores.push(filtros.ativo);
      condicoes.push('ativo = $' + valores.length);
    }

    const where = condicoes.length > 0 ? 'WHERE ' + condicoes.join(' AND ') : '';
    const offset = (filtros.pagina - 1) * filtros.tamanho;

    const total = await query<{ total: string }>(
      this.pool,
      'SELECT count(*)::text AS total FROM catalogo.servicos ' + where,
      valores
    );
    const itens = await query<ServicoRow>(
      this.pool,
      'SELECT id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em ' +
        'FROM catalogo.servicos ' +
        where +
        ' ORDER BY criado_em DESC, id ASC ' +
        'LIMIT $' +
        (valores.length + 1) +
        ' OFFSET $' +
        (valores.length + 2),
      [...valores, filtros.tamanho, offset]
    );

    return {
      itens,
      total: Number(total[0]?.total ?? 0)
    };
  }

  async atualizar(
    id: string,
    dados: AtualizarServicoRepositoryInput
  ): Promise<ServicoRow | null> {
    const campos: string[] = [];
    const valores: unknown[] = [];

    if (dados.nome !== undefined) {
      valores.push(dados.nome);
      campos.push('nome = $' + valores.length);
    }
    if (dados.descricao !== undefined) {
      valores.push(dados.descricao);
      campos.push('descricao = $' + valores.length);
    }
    if (dados.precoCentavos !== undefined) {
      valores.push(dados.precoCentavos);
      campos.push('preco_centavos = $' + valores.length);
    }
    if (dados.duracaoMinutos !== undefined) {
      valores.push(dados.duracaoMinutos);
      campos.push('duracao_minutos = $' + valores.length);
    }
    if (dados.ativo !== undefined) {
      valores.push(dados.ativo);
      campos.push('ativo = $' + valores.length);
    }

    if (campos.length === 0) {
      return this.consultarPorId(id);
    }

    valores.push(id);
    const resultado = await query<ServicoRow>(
      this.pool,
      'UPDATE catalogo.servicos SET ' +
        campos.join(', ') +
        ', atualizado_em = now() WHERE id = $' +
        valores.length +
        ' RETURNING id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em',
      valores
    );
    return resultado[0] ?? null;
  }

  async desativar(id: string): Promise<ServicoRow | null> {
    const resultado = await query<ServicoRow>(
      this.pool,
      'UPDATE catalogo.servicos SET ativo = false, atualizado_em = now() ' +
        'WHERE id = $1 ' +
        'RETURNING id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em',
      [id]
    );
    return resultado[0] ?? null;
  }

  async profissionalExiste(profissionalId: string): Promise<boolean> {
    const resultado = await query<{ existe: boolean }>(
      this.pool,
      'SELECT EXISTS (' +
        'SELECT 1 FROM usuarios.profissionais AS p ' +
        'INNER JOIN usuarios.usuarios AS u ON u.id = p.usuario_id ' +
        'WHERE p.id = $1 AND u.papel = $2' +
        ') AS existe',
      [profissionalId, 'PROFESSIONAL']
    );
    return resultado[0]?.existe === true;
  }
}
