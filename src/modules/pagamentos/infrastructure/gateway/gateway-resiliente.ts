import {
  CircuitBreaker,
  CircuitOpenError
} from '../../../../shared/resilience/circuit-breaker.js';
import { GatewayIndisponivelError } from '../../../../shared/errors/concrete-errors.js';
import type { AppLogger } from '../../../../shared/logger/logger.js';
import type { DadosAutorizacao, PagamentoGateway, RespostaGateway } from './pagamento-gateway.js';

export interface GatewayResilienteOptions {
  timeoutMs: number;
  maxAttempts: number;
  baseDelayMs: number;
  circuitBreaker: CircuitBreaker;
}

export class TimeoutDoGatewayError extends Error {
  constructor(timeoutMs: number) {
    super('Tempo limite excedido na chamada ao gateway');
    this.name = 'TimeoutDoGatewayError';
  }
}

/**
 * Aplica timeout por tentativa, repeticao com espera crescente e circuit
 * breaker. O budget total fica em 3 tentativas de 500 ms mais 300 ms de
 * espera, dentro da janela de 2 s do pagamento.
 */
export class GatewayResiliente implements PagamentoGateway {
  constructor(
    private readonly gateway: PagamentoGateway,
    private readonly opcoes: GatewayResilienteOptions,
    private readonly logger: AppLogger
  ) {}

  async autorizar(dados: DadosAutorizacao): Promise<RespostaGateway> {
    let ultimaErro: unknown;
    for (let tentativa = 1; tentativa <= this.opcoes.maxAttempts; tentativa += 1) {
      const inicio = process.hrtime.bigint();
      try {
        const resposta = await this.opcoes.circuitBreaker.executar(() =>
          this.comTimeout(() => this.gateway.autorizar(dados))
        );
        this.logger.info(
          {
            message: 'payment.gateway.call',
            tentativa,
            aprovado: resposta.aprovado,
            durationMs: Math.round(
              (Number(process.hrtime.bigint() - inicio) / 1_000_000) * 100
            ) / 100
          },
          'chamada ao gateway concluída'
        );
        return resposta;
      } catch (erro) {
        ultimaErro = erro;
        const duracao = Math.round(
          (Number(process.hrtime.bigint() - inicio) / 1_000_000) * 100
        ) / 100;
        this.logger.warn(
          {
            message: 'payment.gateway.retry',
            tentativa,
            duracaoMs: duracao,
            erro: erro instanceof Error ? erro.message : String(erro),
            circuito: this.opcoes.circuitBreaker.snapshot.estado
          },
          'falha na chamada ao gateway'
        );
        if (tentativa < this.opcoes.maxAttempts) {
          await this.esperar(this.opcoes.baseDelayMs * tentativa);
        }
      }
    }
    throw new GatewayIndisponivelError(
      {
        tentativas: this.opcoes.maxAttempts,
        causa: ultimaErro instanceof Error ? ultimaErro.message : undefined
      },
      ultimaErro
    );
  }

  private comTimeout<T>(acao: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const temporizador = setTimeout(() => {
        reject(new TimeoutDoGatewayError(this.opcoes.timeoutMs));
      }, this.opcoes.timeoutMs);
      acao()
        .then((resultado) => {
          clearTimeout(temporizador);
          resolve(resultado);
        })
        .catch((erro: unknown) => {
          clearTimeout(temporizador);
          reject(erro);
        });
    });
  }

  private esperar(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export { CircuitOpenError };
