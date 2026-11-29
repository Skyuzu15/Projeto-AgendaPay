import { describe, expect, it } from 'vitest';
import { AgendamentoService } from '../../src/modules/agendamento/application/agendamento.service.js';
import { PagamentoService } from '../../src/modules/pagamentos/application/pagamento.service.js';
import type { AgendamentoRepository } from '../../src/modules/agendamento/infrastructure/agendamento-repository.js';
import type { PagamentoRepository } from '../../src/modules/pagamentos/infrastructure/pagamento-repository.js';
import type { OutboxRepository } from '../../src/shared/events/outbox-repository.js';
import type { CacheAside } from '../../src/shared/cache/cache-aside.js';
import type { AppLogger } from '../../src/shared/logger/logger.js';

interface ClienteFalso {
  query: (texto: string) => Promise<unknown>;
  release: () => void;
}

function poolFalso() {
  const clientes: ClienteFalso[] = [];
  const pool = {
    connect: async () => {
      const cliente: ClienteFalso = {
        query: async () => ({ rows: [], rowCount: 0 }),
        release: () => undefined
      };
      clientes.push(cliente);
      return cliente;
    }
  };
  return { pool: pool as never, clientes };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
    debug: () => undefined
  } as unknown as AppLogger;
}

describe('escrita transacional da outbox', () => {
  it('grava reserva, idempotencia e evento da outbox no mesmo cliente', async () => {
    const { pool, clientes: clientesDoPool } = poolFalso();
    const clientes: unknown[] = [];

    const repositorio = {
      buscarIdempotencia: async () => null,
      consultarPorId: async () => null,
      servicoPublico: async () => ({
        id: 'servico-1',
        profissional_id: 'profissional-1',
        nome: 'Corte',
        preco_centavos: 5000,
        duracao_minutos: 30,
        ativo: true
      }),
      criar: async (_dados: unknown, client?: unknown) => {
        clientes.push(client);
        return {
          id: 'agendamento-1',
          servico_id: 'servico-1',
          profissional_id: 'profissional-1',
          cliente_id: 'cliente-1',
          inicio: new Date('2026-03-10T13:00:00.000Z'),
          fim: new Date('2026-03-10T13:30:00.000Z'),
          valor_centavos: 5000,
          status: 'AGUARDANDO_PAGAMENTO',
          criado_em: new Date('2026-03-01T10:00:00.000Z'),
          cancelado_em: null,
          motivo_cancelamento: null
        };
      },
      registrarIdempotencia: async (_dados: unknown, client?: unknown) => {
        clientes.push(client);
      },
      atualizarStatus: async () => null,
      listar: async () => ({ itens: [], total: 0 }),
      horariosDeTrabalho: async () => [],
      occupiedSlots: async () => []
    } as unknown as AgendamentoRepository;

    let clienteOutbox: unknown = null;
    const outbox = {
      enqueue: async (_client: unknown, _envelope: unknown) => {
        clienteOutbox = _client;
      }
    } as unknown as OutboxRepository;

    const cache = {
      invalidateByPrefix: async () => undefined,
      getOrSet: async () => ({ valor: undefined, outcome: 'bypass' })
    } as unknown as CacheAside;

    const service = new AgendamentoService({
      pool,
      repositorio,
      outbox,
      cache,
      logger: loggerFalso(),
      ttlAgendaSegundos: 60
    });

    await service.criar(
      {
        servicoId: 'servico-1',
        inicio: '2026-03-10T13:00:00.000Z',
        idempotencyKey: 'chave-1'
      },
      {
        requestId: 'req-1',
        correlationId: 'corr-1',
        clienteId: 'cliente-1',
        role: 'CLIENT'
      }
    );

    expect(clientes).toHaveLength(2);
    expect(clientesDoPool).toHaveLength(1);
    expect(clientes[0]).toBe(clientesDoPool[0]);
    expect(clientes[1]).toBe(clientesDoPool[0]);
    expect(clienteOutbox).toBe(clientesDoPool[0]);
  });

  it('grava pagamento e idempotencia em uma transacao, e status e outbox em outra', async () => {
    const { pool, clientes: clientesDoPool } = poolFalso();
    const criacao: unknown[] = [];
    const idempotencia: unknown[] = [];
    const status: unknown[] = [];

    const repositorio = {
      buscarIdempotencia: async () => null,
      consultarPorId: async (id: string) =>
        id === 'pagamento-1'
          ? {
              id: 'pagamento-1',
              agendamento_id: 'agendamento-1',
              usuario_id: 'cliente-1',
              valor_centavos: 5000,
              moeda: 'BRL',
              metodo: 'PIX',
              status: 'PENDENTE',
              tentativas: 0,
              gateway_referencia: null,
              criado_em: new Date('2026-03-01T10:00:00.000Z'),
              atualizado_em: new Date('2026-03-01T10:00:00.000Z')
            }
          : null,
      consultarAtivoPorAgendamento: async () => null,
      valorDoAgendamento: async () => ({ valor_centavos: 5000, cliente_id: 'cliente-1' }),
      criar: async (_dados: unknown, client?: unknown) => {
        criacao.push(client);
        return {
          id: 'pagamento-1',
          agendamento_id: 'agendamento-1',
          usuario_id: 'cliente-1',
          valor_centavos: 5000,
          moeda: 'BRL',
          metodo: 'PIX',
          status: 'PENDENTE',
          tentativas: 0,
          gateway_referencia: null,
          criado_em: new Date('2026-03-01T10:00:00.000Z'),
          atualizado_em: new Date('2026-03-01T10:00:00.000Z')
        };
      },
      registrarIdempotencia: async (_dados: unknown, client?: unknown) => {
        idempotencia.push(client);
      },
      registrarTentativa: async () => undefined,
      atualizarStatus: async (_id: string, _status: string, _ref?: unknown, client?: unknown) => {
        status.push(client);
        return null;
      },
      listar: async () => ({ itens: [], total: 0 })
    } as unknown as PagamentoRepository;

    const clienteOutbox: unknown[] = [];
    const outbox = {
      enqueue: async (_client: unknown, _envelope: unknown) => {
        clienteOutbox.push(_client);
      }
    } as unknown as OutboxRepository;

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox,
      gateway: {
        autorizar: async () => ({
          aprovado: true,
          codigoAutorizacao: 'AUTH-1',
          motivo: null
        })
      },
      logger: loggerFalso()
    });

    await service.criar(
      { agendamentoId: 'agendamento-1', metodo: 'PIX', idempotencyKey: 'chave-1' },
      {
        requestId: 'req-1',
        correlationId: 'corr-1',
        usuarioId: 'cliente-1',
        role: 'CLIENT'
      }
    );

    // Transacao 1: criacao do pagamento e registro da idempotencia.
    expect(criacao).toHaveLength(1);
    expect(idempotencia[0]).toBe(criacao[0]);
    // Transacao 2: status do pagamento e evento da outbox.
    expect(status).toHaveLength(1);
    expect(clienteOutbox[0]).toBe(status[0]);
    // As duas transacoes sao distintas: a chamada ao gateway fica entre elas.
    expect(clientesDoPool).toHaveLength(2);
    expect(criacao[0]).toBe(clientesDoPool[0]);
    expect(status[0]).toBe(clientesDoPool[1]);
    expect(criacao[0]).not.toBe(status[0]);
  });
});
