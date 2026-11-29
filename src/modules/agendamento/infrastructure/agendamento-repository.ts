import type { Pool, PoolClient } from 'pg';
import { ConflitoDeAgendaError } from '../domain/errors.js';

export interface AgendamentoRow {
  id: string;
  servico_id: string;
  profissional_id: string;
  cliente_id: string;
  inicio: Date;
  fim: Date;
  valor_centavos: number;
  status: string;
  criado_em: Date;
  cancelado_em: Date | null;
  motivo_cancelamento: string | null;
}

export interface ServicoPublicoRow {
  id: string;
  profissional_id: string;
  nome: string;
  preco_centavos: number;
  duracao_minutos: number;
  ativo: boolean;
}

export interface HorarioTrabalhoRow {
  profissional_id: string;
  dia_semana: number;
  inicio_minuto: number;
  fim_minuto: number;
  duracao_padrao_minutos: number;
}

export interface AgendamentoPaginado {
  itens: AgendamentoRow[];
  total: number;
}

interface ErroPostgres {
  code?: string;
  constraint?: string;
}

export class AgendamentoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(
    dados: {
      id: string;
      servicoId: string;
      profissionalId: string;
      clienteId: string;
      inicio: Date;
      fim: Date;
      valorCentavos: number;
    },
    client?: PoolClient
  ): Promise<AgendamentoRow> {
    const executor = client ?? this.pool;
    try {
      const resultado = await executor.query<AgendamentoRow>(
        'INSERT INTO agendamento.appointments ' +
          '(id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status) ' +
          'VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ' +
          'RETURNING id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento',
        [
          dados.id,
          dados.servicoId,
          dados.profissionalId,
          dados.clienteId,
          dados.inicio,
          dados.fim,
          dados.valorCentavos,
          'AGUARDANDO_PAGAMENTO'
        ]
      );
      return resultado.rows[0] as AgendamentoRow;
    } catch (erro) {
      const postgres = erro as ErroPostgres;
      if (postgres.code === '23P01') {
        throw new ConflitoDeAgendaError({
          profissionalId: dados.profissionalId,
          inicio: dados.inicio.toISOString(),
          fim: dados.fim.toISOString()
        });
      }
      throw erro;
    }
  }

  async consultarPorId(id: string, client?: PoolClient): Promise<AgendamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<AgendamentoRow>(
      'SELECT id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento ' +
        'FROM agendamento.appointments WHERE id = $1',
      [id]
    );
    return resultado.rows[0] ?? null;
  }

  async listar(
    filtros: {
      clienteId?: string;
      profissionalId?: string;
      status?: string;
      pagina: number;
      tamanho: number;
    },
    client?: PoolClient
  ): Promise<AgendamentoPaginado> {
    const executor = client ?? this.pool;
    const condicoes: string[] = [];
    const valores: unknown[] = [];
    if (filtros.clienteId) {
      valores.push(filtros.clienteId);
      condicoes.push('cliente_id = $' + valores.length);
    }
    if (filtros.profissionalId) {
      valores.push(filtros.profissionalId);
      condicoes.push('profissional_id = $' + valores.length);
    }
    if (filtros.status) {
      valores.push(filtros.status);
      condicoes.push('status = $' + valores.length);
    }
    const where = condicoes.length > 0 ? 'WHERE ' + condicoes.join(' AND ') : '';
    const offset = (filtros.pagina - 1) * filtros.tamanho;

    const total = await executor.query<{ total: string }>(
      'SELECT count(*)::text AS total FROM agendamento.appointments ' + where,
      valores
    );
    const itens = await executor.query<AgendamentoRow>(
      'SELECT id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento ' +
        'FROM agendamento.appointments ' +
        where +
        ' ORDER BY inicio DESC LIMIT $' +
        (valores.length + 1) +
        ' OFFSET $' +
        (valores.length + 2),
      [...valores, filtros.tamanho, offset]
    );
    return {
      itens: itens.rows,
      total: Number(total.rows[0]?.total ?? 0)
    };
  }

  async atualizarStatus(
    id: string,
    status: string,
    extras: { canceladoEm?: Date; motivoCancelamento?: string } = {},
    client?: PoolClient
  ): Promise<AgendamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<AgendamentoRow>(
      'UPDATE agendamento.appointments SET status = $2, cancelado_em = COALESCE($3, cancelado_em), ' +
        'motivo_cancelamento = COALESCE($4, motivo_cancelamento), atualizado_em = now() ' +
        'WHERE id = $1 ' +
        'RETURNING id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento',
      [id, status, extras.canceladoEm ?? null, extras.motivoCancelamento ?? null]
    );
    return resultado.rows[0] ?? null;
  }

  async servicoPublico(
    servicoId: string,
    client?: PoolClient
  ): Promise<ServicoPublicoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<ServicoPublicoRow>(
      'SELECT id, profissional_id, nome, preco_centavos, duracao_minutos, ativo FROM catalogo.v_servicos_publicados WHERE id = $1',
      [servicoId]
    );
    return resultado.rows[0] ?? null;
  }

  async horariosDeTrabalho(
    profissionalId: string,
    diaSemana: number,
    client?: PoolClient
  ): Promise<HorarioTrabalhoRow[]> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<HorarioTrabalhoRow>(
      'SELECT profissional_id, dia_semana, inicio_minuto, fim_minuto, duracao_padrao_minutos ' +
        'FROM agendamento.horarios_trabalho WHERE profissional_id = $1 AND dia_semana = $2',
      [profissionalId, diaSemana]
    );
    return resultado.rows;
  }

  async occupiedSlots(
    profissionalId: string,
    dia: Date,
    client?: PoolClient
  ): Promise<{ inicio: Date; fim: Date }[]> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{ inicio: Date; fim: Date }>(
      "SELECT inicio, fim FROM agendamento.appointments " +
        "WHERE profissional_id = $1 AND status IN ('AGUARDANDO_PAGAMENTO', 'CONFIRMADO') " +
        'AND inicio >= $2 AND inicio < $3',
      [profissionalId, dia, new Date(dia.getTime() + 24 * 60 * 60 * 1000)]
    );
    return resultado.rows;
  }

  async registrarIdempotencia(
    dados: {
      clienteId: string;
      chave: string;
      hashRequisicao: string;
      agendamentoId: string;
    },
    client?: PoolClient
  ): Promise<void> {
    const executor = client ?? this.pool;
    await executor.query(
      'INSERT INTO agendamento.idempotencia (cliente_id, chave, hash_requisicao, agendamento_id) ' +
        'VALUES ($1, $2, $3, $4) ON CONFLICT (cliente_id, chave) DO NOTHING',
      [dados.clienteId, dados.chave, dados.hashRequisicao, dados.agendamentoId]
    );
  }

  async buscarIdempotencia(
    clienteId: string,
    chave: string,
    client?: PoolClient
  ): Promise<{
    hash_requisicao: string;
    agendamento_id: string;
  } | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{
      hash_requisicao: string;
      agendamento_id: string;
    }>(
      'SELECT hash_requisicao, agendamento_id FROM agendamento.idempotencia WHERE cliente_id = $1 AND chave = $2',
      [clienteId, chave]
    );
    return resultado.rows[0] ?? null;
  }
}
