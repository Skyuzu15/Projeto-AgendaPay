import type { Pool, PoolClient } from 'pg';
import { query, withTransaction } from '../../../shared/database/pool.js';
import { BancoIndisponivelError } from '../../../shared/errors/concrete-errors.js';

export interface NotificacaoRow {
  id: string;
  usuario_id: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
  status: string;
  lida_em: Date | null;
  criado_em: Date;
}

export interface NotificacaoPaginado {
  itens: NotificacaoRow[];
  total: number;
}

export interface CriarNotificacaoRepositoryInput {
  id: string;
  usuarioId: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
}

export class NotificacaoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(dados: CriarNotificacaoRepositoryInput): Promise<NotificacaoRow> {
    return withTransaction(this.pool, async (client) =>
      this.criarComCliente(client, dados)
    );
  }

  async criarComCliente(
    client: PoolClient,
    dados: CriarNotificacaoRepositoryInput
  ): Promise<NotificacaoRow> {
    const resultado = await client.query<NotificacaoRow>(
      'INSERT INTO notificacoes.notificacoes ' +
        '(id, usuario_id, tipo, canal, titulo, corpo, status) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7) ' +
        'RETURNING id, usuario_id, tipo, canal, titulo, corpo, status, lida_em, criado_em',
      [
        dados.id,
        dados.usuarioId,
        dados.tipo,
        dados.canal,
        dados.titulo,
        dados.corpo,
        'PENDENTE'
      ]
    );
    const notificacao = resultado.rows[0];
    if (!notificacao) {
      throw new BancoIndisponivelError('criar notificação');
    }
    return notificacao;
  }

  async listarPorUsuario(
    usuarioId: string,
    pagina: number,
    tamanho: number
  ): Promise<NotificacaoPaginado> {
    const offset = (pagina - 1) * tamanho;
    const total = await query<{ total: string }>(
      this.pool,
      'SELECT count(*)::text AS total FROM notificacoes.notificacoes WHERE usuario_id = $1',
      [usuarioId]
    );
    const itens = await query<NotificacaoRow>(
      this.pool,
      'SELECT id, usuario_id, tipo, canal, titulo, corpo, status, lida_em, criado_em ' +
        'FROM notificacoes.notificacoes WHERE usuario_id = $1 ' +
        'ORDER BY criado_em DESC, id ASC LIMIT $2 OFFSET $3',
      [usuarioId, tamanho, offset]
    );
    return {
      itens,
      total: Number(total[0]?.total ?? 0)
    };
  }

  async marcarComoLida(
    id: string,
    usuarioId: string
  ): Promise<NotificacaoRow | null> {
    const resultado = await query<NotificacaoRow>(
      this.pool,
      'UPDATE notificacoes.notificacoes ' +
        "SET status = 'LIDA', lida_em = COALESCE(lida_em, now()) " +
        'WHERE id = $1 AND usuario_id = $2 ' +
        'RETURNING id, usuario_id, tipo, canal, titulo, corpo, status, lida_em, criado_em',
      [id, usuarioId]
    );
    return resultado[0] ?? null;
  }

  async usuarioIdDoProfissional(profissionalId: string): Promise<string | null> {
    const resultado = await query<{ usuario_id: string }>(
      this.pool,
      'SELECT usuario_id FROM usuarios.profissionais WHERE id = $1 LIMIT 1',
      [profissionalId]
    );
    return resultado[0]?.usuario_id ?? null;
  }

  async transacionar<T>(
    operacao: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    return withTransaction(this.pool, operacao);
  }
}
