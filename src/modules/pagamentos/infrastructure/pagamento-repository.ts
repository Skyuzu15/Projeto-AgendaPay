import type { Pool, PoolClient } from 'pg';

export interface PagamentoRow {
  id: string;
  agendamento_id: string;
  usuario_id: string;
  valor_centavos: number;
  moeda: string;
  metodo: string;
  status: string;
  tentativas: number;
  gateway_referencia: string | null;
  criado_em: Date;
  atualizado_em: Date;
}

export class PagamentoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(
    dados: {
      id: string;
      agendamentoId: string;
      usuarioId: string;
      valorCentavos: number;
      metodo: string;
    },
    client?: PoolClient
  ): Promise<PagamentoRow> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      'INSERT INTO pagamentos.pagamentos ' +
        '(id, agendamento_id, usuario_id, valor_centavos, metodo, status) ' +
        'VALUES ($1, $2, $3, $4, $5, $6) ' +
        'RETURNING id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em',
      [
        dados.id,
        dados.agendamentoId,
        dados.usuarioId,
        dados.valorCentavos,
        dados.metodo,
        'PENDENTE'
      ]
    );
    return resultado.rows[0] as PagamentoRow;
  }

  async consultarPorId(id: string, client?: PoolClient): Promise<PagamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      'SELECT id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em ' +
        'FROM pagamentos.pagamentos WHERE id = $1',
      [id]
    );
    return resultado.rows[0] ?? null;
  }

  async consultarAtivoPorAgendamento(
    agendamentoId: string,
    client?: PoolClient
  ): Promise<PagamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      "SELECT id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em " +
        "FROM pagamentos.pagamentos WHERE agendamento_id = $1 AND status IN ('PENDENTE', 'PROCESSANDO', 'CONFIRMADO') " +
        'ORDER BY criado_em DESC LIMIT 1',
      [agendamentoId]
    );
    return resultado.rows[0] ?? null;
  }

  async atualizarStatus(
    id: string,
    status: string,
    gatewayReferencia?: string | null,
    client?: PoolClient
  ): Promise<PagamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      'UPDATE pagamentos.pagamentos SET status = $2, gateway_referencia = COALESCE($3, gateway_referencia), atualizado_em = now() ' +
        'WHERE id = $1 ' +
        'RETURNING id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em',
      [id, status, gatewayReferencia ?? null]
    );
    return resultado.rows[0] ?? null;
  }

  async registrarTentativa(id: string, client?: PoolClient): Promise<void> {
    const executor = client ?? this.pool;
    await executor.query(
      'UPDATE pagamentos.pagamentos SET status = $2, tentativas = tentativas + 1, atualizado_em = now() WHERE id = $1',
      [id, 'PROCESSANDO']
    );
  }

  async listar(
    filtros: {
      usuarioId?: string;
      agendamentoId?: string;
      pagina: number;
      tamanho: number;
    },
    client?: PoolClient
  ): Promise<{ itens: PagamentoRow[]; total: number }> {
    const executor = client ?? this.pool;
    const condicoes: string[] = [];
    const valores: unknown[] = [];
    if (filtros.usuarioId) {
      valores.push(filtros.usuarioId);
      condicoes.push('usuario_id = $' + valores.length);
    }
    if (filtros.agendamentoId) {
      valores.push(filtros.agendamentoId);
      condicoes.push('agendamento_id = $' + valores.length);
    }
    const where = condicoes.length > 0 ? 'WHERE ' + condicoes.join(' AND ') : '';
    const offset = (filtros.pagina - 1) * filtros.tamanho;

    const total = await executor.query<{ total: string }>(
      'SELECT count(*)::text AS total FROM pagamentos.pagamentos ' + where,
      valores
    );
    const itens = await executor.query<PagamentoRow>(
      'SELECT id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em ' +
        'FROM pagamentos.pagamentos ' +
        where +
        ' ORDER BY criado_em DESC LIMIT $' +
        (valores.length + 1) +
        ' OFFSET $' +
        (valores.length + 2),
      [...valores, filtros.tamanho, offset]
    );
    return { itens: itens.rows, total: Number(total.rows[0]?.total ?? 0) };
  }

  async registrarIdempotencia(
    dados: {
      usuarioId: string;
      chave: string;
      hashRequisicao: string;
      pagamentoId: string;
    },
    client?: PoolClient
  ): Promise<void> {
    const executor = client ?? this.pool;
    await executor.query(
      'INSERT INTO pagamentos.idempotencia (usuario_id, chave, hash_requisicao, pagamento_id) ' +
        'VALUES ($1, $2, $3, $4) ON CONFLICT (usuario_id, chave) DO NOTHING',
      [dados.usuarioId, dados.chave, dados.hashRequisicao, dados.pagamentoId]
    );
  }

  async buscarIdempotencia(
    usuarioId: string,
    chave: string,
    client?: PoolClient
  ): Promise<{ hash_requisicao: string; pagamento_id: string } | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{
      hash_requisicao: string;
      pagamento_id: string;
    }>(
      'SELECT hash_requisicao, pagamento_id FROM pagamentos.idempotencia WHERE usuario_id = $1 AND chave = $2',
      [usuarioId, chave]
    );
    return resultado.rows[0] ?? null;
  }

  async valorDoAgendamento(
    agendamentoId: string,
    client?: PoolClient
  ): Promise<{
    valor_centavos: number;
    cliente_id: string;
  } | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{
      valor_centavos: number;
      cliente_id: string;
    }>(
      'SELECT valor_centavos, cliente_id FROM agendamento.appointments WHERE id = $1',
      [agendamentoId]
    );
    return resultado.rows[0] ?? null;
  }
}
