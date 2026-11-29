import { describe, expect, it } from 'vitest';
import { CircuitBreaker } from '../../src/shared/resilience/circuit-breaker.js';
import { GatewayIndisponivelError } from '../../src/shared/errors/concrete-errors.js';
import { GatewayResiliente } from '../../src/modules/pagamentos/infrastructure/gateway/gateway-resiliente.js';
import type {
  DadosAutorizacao,
  PagamentoGateway,
  RespostaGateway
} from '../../src/modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined
  } as never;
}

const dados: DadosAutorizacao = {
  referencia: 'pagamento-1',
  valorCentavos: 10000,
  moeda: 'BRL',
  metodo: 'PIX'
};

describe('GatewayResiliente', () => {
  it('repete a chamada e respeita o orcamento de 2 segundos', async () => {
    let tentativas = 0;
    const gateway: PagamentoGateway = {
      autorizar: async () => {
        tentativas += 1;
        throw new Error('timeout');
      }
    };
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 100,
      windowMs: 30_000,
      openMs: 30_000,
      halfOpenCalls: 3,
      minimumCalls: 20
    });
    const resiliente = new GatewayResiliente(
      gateway,
      {
        timeoutMs: 500,
        maxAttempts: 3,
        baseDelayMs: 100,
        circuitBreaker: breaker
      },
      loggerFalso()
    );

    const inicio = Date.now();
    await expect(resiliente.autorizar(dados)).rejects.toBeInstanceOf(
      GatewayIndisponivelError
    );
    const duracao = Date.now() - inicio;

    expect(tentativas).toBe(3);
    expect(duracao).toBeLessThanOrEqual(2_000);
  });

  it('devolve a aprovacao na primeira tentativa bem sucedida', async () => {
    const resposta: RespostaGateway = {
      aprovado: true,
      codigoAutorizacao: 'AUTH-1',
      motivo: null
    };
    const gateway: PagamentoGateway = {
      autorizar: async () => resposta
    };
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 50,
      windowMs: 30_000,
      openMs: 30_000,
      halfOpenCalls: 3,
      minimumCalls: 20
    });
    const resiliente = new GatewayResiliente(
      gateway,
      {
        timeoutMs: 500,
        maxAttempts: 3,
        baseDelayMs: 100,
        circuitBreaker: breaker
      },
      loggerFalso()
    );

    await expect(resiliente.autorizar(dados)).resolves.toEqual(resposta);
  });
});
