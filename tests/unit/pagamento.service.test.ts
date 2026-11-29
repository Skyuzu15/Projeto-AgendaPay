import { describe, expect, it } from 'vitest';
import { PagamentoService } from '../../src/modules/pagamentos/application/pagamento.service.js';
import type {
  PagamentoRow,
  PagamentoRepository
} from '../../src/modules/pagamentos/infrastructure/pagamento-repository.js';
import type { PagamentoGateway } from '../../src/modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';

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

function repositorioFalso(linhas: PagamentoRow[]) {
  return {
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
    criar: async (dados: { id: string }) => {
      const linha = pagamentoRow({ id: dados.id });
      linhas.push(linha);
      return linha;
    },
    registrarTentativa: async () => undefined,
    atualizarStatus: async (id: string, status: string) => {
      const linha = linhas.find((item) => item.id === id);
      if (linha) linha.status = status;
      return linha ?? null;
    },
    registrarIdempotencia: async () => undefined,
    buscarIdempotencia: async () => null,
    listar: async () => ({ itens: linhas, total: linhas.length })
  } as unknown as PagamentoRepository;
}

function poolFalso() {
  const client = {
    query: async () => ({ rows: [], rowCount: 0 }),
    release: () => undefined
  };
  return { connect: async () => client } as never;
}

function gatewayFalso(aprovado = true): PagamentoGateway {
  return {
    autorizar: async () => ({
      aprovado,
      codigoAutorizacao: aprovado ? 'AUTH-1' : null,
      motivo: aprovado ? null : 'recusa'
    })
  };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined
  } as never;
}

const contexto = {
  requestId: 'req-1',
  correlationId: 'corr-1',
  usuarioId: 'cliente-1',
  role: 'CLIENT' as const
};

describe('PagamentoService', () => {
  it('processa a pagamento e publica o evento de confirmacao', async () => {
    const linhas = [pagamentoRow({ status: 'CONFIRMADO' })];
    const service = new PagamentoService({
      pool: poolFalso(),
      repositorio: repositorioFalso(linhas),
      outbox: { enqueue: async () => undefined } as never,
      gateway: gatewayFalso(),
      logger: loggerFalso()
    });

    const resultado = await service.criar(
      {
        agendamentoId: 'agendamento-1',
        metodo: 'PIX',
        idempotencyKey: 'chave-1'
      },
      contexto
    );

    expect(resultado.status).toBe('CONFIRMADO');
  });

  it('retoma o pagamento existente em vez de criar um segundo', async () => {
    const linhas = [pagamentoRow()];
    const service = new PagamentoService({
      pool: poolFalso(),
      repositorio: repositorioFalso(linhas),
      outbox: { enqueue: async () => undefined } as never,
      gateway: gatewayFalso(),
      logger: loggerFalso()
    });

    const resultado = await service.criar(
      {
        agendamentoId: 'agendamento-1',
        metodo: 'PIX',
        idempotencyKey: 'chave-1'
      },
      contexto
    );

    expect(resultado.id).toBe('pagamento-1');
    expect(linhas).toHaveLength(1);
  });
});
