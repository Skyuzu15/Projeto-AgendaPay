import { describe, expect, it } from 'vitest';
import { CircuitBreaker, CircuitOpenError } from '../../src/shared/resilience/circuit-breaker.js';

describe('CircuitBreaker', () => {
  it('abre o circuito quando a taxa de falhas passa do limiar', async () => {
    let agora = 0;
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 50,
      windowMs: 30_000,
      openMs: 30_000,
      halfOpenCalls: 3,
      minimumCalls: 4,
      now: () => agora
    });

    for (let indice = 0; indice < 2; indice += 1) {
      await breaker
        .executar(async () => {
          throw new Error('falha');
        })
        .catch(() => undefined);
    }
    await breaker
      .executar(async () => 'ok')
      .catch(() => undefined);

    expect(breaker.snapshot.estado).toBe('FECHADO');
    await breaker
      .executar(async () => {
        throw new Error('falha');
      })
      .catch(() => undefined);

    expect(breaker.snapshot.estado).toBe('ABERTO');
    await expect(breaker.executar(async () => 'ok')).rejects.toBeInstanceOf(
      CircuitOpenError
    );
  });

  it('volta a permitir chamadas depois do tempo de abertura', async () => {
    let agora = 0;
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 50,
      windowMs: 30_000,
      openMs: 10_000,
      halfOpenCalls: 1,
      minimumCalls: 2,
      now: () => agora
    });

    for (let indice = 0; indice < 2; indice += 1) {
      await breaker
        .executar(async () => {
          throw new Error('falha');
        })
        .catch(() => undefined);
    }
    expect(breaker.snapshot.estado).toBe('ABERTO');

    agora = 11_000;
    const resultado = await breaker.executar(async () => 'ok');
    expect(resultado).toBe('ok');
    expect(breaker.snapshot.estado).toBe('FECHADO');
  });
});
