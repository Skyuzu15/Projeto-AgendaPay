import { describe, expect, it } from 'vitest';
import { PagamentoService } from '../../src/modules/pagamentos/application/pagamento.service.js';
import { GatewayIndisponivelError } from '../../src/shared/errors/concrete-errors.js';
import type {
  PagamentoRow,
  PagamentoRepository
} from '../../src/modules/pagamentos/infrastructure/pagamento-repository.js';
import type { PagamentoGateway } from '../../src/modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';

interface ClienteFalso {
  consultas: string[];
  query: (texto: string) => Promise<unknown>;
  release: () => void;
}

interface EstadoPool {
  ativos: number;
  clientes: ClienteFalso[];
}

function poolFalso() {
  const estado: EstadoPool = { ativos: 0, clientes: [] };
  const pool = {
    connect: async () => {
      estado.ativos += 1;
      const cliente: ClienteFalso = {
        consultas: [],
        query: async (texto: string) => {
          cliente.consultas.push(texto);
          return { rows: [], rowCount: 0 };
        },
        release: () => {
          estado.ativos -= 1;
        }
      };
      estado.clientes.push(cliente);
      return cliente;
    }
  };
  return { pool: pool as never, estado };
}

function pagamentoRow(overrides: Partial<PagamentoRow> = {}): PagamentoRow {
  return {
    id: 'pagamento-1',
    agendamento_id: 'agendamento-1',
    usuario_id: 'cliente-1',
    valor_centavos: 12000,
    moeda: 'BRL',
    metodo: 'PIX',
    status: 'PENDENTE',
    tentativas: 0,
    gateway_referencia: null,
    criado_em: new Date('2026-03-01T10:00:00.000Z'),
    atualizado_em: new Date('2026-03-01T10:00:00.000Z'),
    ...overrides
  };
}

interface UsoRepositorio {
  criar: unknown[];
  idempotencia: unknown[];
  registrarTentativa: unknown[];
  atualizarStatus: unknown[];
  idempotencias: { usuarioId: string; chave: string; pagamentoId: string }[];
}

function repositorioFalso(linhas: PagamentoRow[]) {
  const uso: UsoRepositorio = {
    criar: [],
    idempotencia: [],
    registrarTentativa: [],
    atualizarStatus: [],
    idempotencias: []
  };
  const repositorio = {
    consultarPorId: async (id: string) =>
      linhas.find((linha) => linha.id === id) ?? null,
    consultarAtivoPorAgendamento: async (agendamentoId: string) =>
      linhas.find(
        (linha) =>
          linha.agendamento_id === agendamentoId &&
          ['PENDENTE', 'PROCESSANDO', 'CONFIRMADO'].includes(linha.status)
      ) ?? null,
    valorDoAgendamento: async () => ({
      valor_centavos: 12000,
      cliente_id: 'cliente-1'
    }),
    criar: async (dados: { id: string }, client?: unknown) => {
      uso.criar.push(client);
      const linha = pagamentoRow({ id: dados.id });
      linhas.push(linha);
      return linha;
    },
    registrarIdempotencia: async (
      dados: { usuarioId: string; chave: string; pagamentoId: string },
      client?: unknown
    ) => {
      uso.idempotencia.push(client);
      uso.idempotencias.push(dados);
    },
    registrarTentativa: async (id: string, client?: unknown) => {
      uso.registrarTentativa.push(client);
      const linha = linhas.find((item) => item.id === id);
      if (linha) {
        linha.status = 'PROCESSANDO';
        linha.tentativas += 1;
      }
    },
    atualizarStatus: async (
      id: string,
      status: string,
      _referencia?: string | null,
      client?: unknown
    ) => {
      uso.atualizarStatus.push(client);
      const linha = linhas.find((item) => item.id === id);
      if (linha) linha.status = status;
      return linha ?? null;
    },
    buscarIdempotencia: async () => null,
    listar: async () => ({ itens: linhas, total: linhas.length })
  } as unknown as PagamentoRepository;
  return { repositorio, uso };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
    debug: () => undefined
  } as never;
}

const contexto = {
  requestId: 'req-1',
  correlationId: 'corr-1',
  usuarioId: 'cliente-1',
  role: 'CLIENT' as const
};

const dto = {
  agendamentoId: 'agendamento-1',
  metodo: 'PIX' as const,
  idempotencyKey: 'chave-1'
};

describe('fluxo de pagamento sem chamada externa em transacao', () => {
  it('chama o gateway sem nenhuma conexao do pool em uso', async () => {
    const { pool, estado } = poolFalso();
    const linhas: PagamentoRow[] = [];
    const { repositorio } = repositorioFalso(linhas);
    let ativosNaChamada = -1;

    const gateway: PagamentoGateway = {
      autorizar: async () => {
        ativosNaChamada = estado.ativos;
        return { aprovado: true, codigoAutorizacao: 'AUTH-1', motivo: null };
      }
    };

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox: { enqueue: async () => undefined } as never,
      gateway,
      logger: loggerFalso()
    });

    const resultado = await service.criar(dto, contexto);

    expect(ativosNaChamada).toBe(0);
    expect(resultado.status).toBe('CONFIRMADO');
    expect(estado.clientes).toHaveLength(2);
  });

  it('mantem o pagamento como PENDENTE quando o gateway falha', async () => {
    const { pool } = poolFalso();
    const linhas: PagamentoRow[] = [];
    const { repositorio, uso } = repositorioFalso(linhas);
    const eventos: unknown[] = [];

    const gateway: PagamentoGateway = {
      autorizar: async () => {
        throw new GatewayIndisponivelError({ tentativas: 3, causa: 'timeout' });
      }
    };

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox: {
        enqueue: async (_client: unknown, envelope: unknown) => {
          eventos.push(envelope);
        }
      } as never,
      gateway,
      logger: loggerFalso()
    });

    await expect(service.criar(dto, contexto)).rejects.toBeInstanceOf(
      GatewayIndisponivelError
    );

    expect(linhas).toHaveLength(1);
    expect(linhas[0]?.status).toBe('PENDENTE');
    expect(linhas[0]?.tentativas).toBe(1);
    expect(uso.idempotencias).toHaveLength(1);
    expect(uso.idempotencias[0]?.chave).toBe('chave-1');
    expect(eventos).toHaveLength(0);
  });

  it('grava o status e o evento da outbox na mesma transacao', async () => {
    const { pool, estado } = poolFalso();
    const linhas: PagamentoRow[] = [];
    const { repositorio, uso } = repositorioFalso(linhas);
    const clienteOutbox: unknown[] = [];

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox: {
        enqueue: async (client: unknown) => {
          clienteOutbox.push(client);
        }
      } as never,
      gateway: {
        autorizar: async () => ({
          aprovado: true,
          codigoAutorizacao: 'AUTH-1',
          motivo: null
        })
      },
      logger: loggerFalso()
    });

    await service.criar(dto, contexto);

    const clienteStatus = uso.atualizarStatus[0];
    expect(clienteStatus).toBeDefined();
    expect(clienteOutbox[0]).toBe(clienteStatus);
    const transacao = estado.clientes.find((cliente) => cliente === clienteStatus);
    expect(transacao?.consultas).toEqual(['BEGIN', 'COMMIT']);
    expect(uso.criar[0]).not.toBe(clienteStatus);
  });
});
