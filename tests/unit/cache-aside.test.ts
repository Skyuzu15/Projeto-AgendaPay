import { describe, expect, it, vi } from 'vitest';
import { CacheAside } from '../../src/shared/cache/cache-aside.js';
import type { AppLogger } from '../../src/shared/logger/logger.js';

class RedisFalso {
  public readonly store = new Map<string, string>();
  public get = vi.fn(async (chave: string) => this.store.get(chave) ?? null);
  public set = vi.fn(async (chave: string, valor: string) => {
    this.store.set(chave, valor);
    return 'OK';
  });
  public del = vi.fn(async (chave: string) => (this.store.delete(chave) ? 1 : 0));
  public scan = vi.fn(async () => ['0', [...this.store.keys()]] as [string, string[]]);
}

interface LoggerEspiao {
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
}

function loggerFalso(): LoggerEspiao {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

describe('CacheAside', () => {
  it('registra miss na primeira leitura e hit na segunda', async () => {
    const redis = new RedisFalso();
    const logger = loggerFalso();
    const cache = new CacheAside(redis as never, logger as unknown as AppLogger, 120, true);
    const loader = vi.fn(async () => ({ valor: 42 }));

    const primeiro = await cache.getOrSet('chave:1', loader);
    const segundo = await cache.getOrSet('chave:1', loader);

    expect(primeiro.outcome).toBe('miss');
    expect(segundo.outcome).toBe('hit');
    expect(segundo.valor).toEqual({ valor: 42 });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(redis.set).toHaveBeenCalledWith('chave:1', JSON.stringify({ valor: 42 }), 'EX', 120);
  });

  it('registra invalidacao ao remover a chave', async () => {
    const redis = new RedisFalso();
    const logger = loggerFalso();
    const cache = new CacheAside(redis as never, logger as unknown as AppLogger, 120, true);

    await cache.getOrSet('chave:2', async () => 'x');
    await cache.invalidate('chave:2');

    expect(redis.store.has('chave:2')).toBe(false);
    const invalidacao = logger.info.mock.calls.find(
      (argumentos: unknown[]) =>
        (argumentos[0] as { outcome?: string }).outcome === 'invalidation'
    );
    expect(invalidacao).toBeDefined();
  });

  it('nao consulta o redis quando o cache esta desabilitado', async () => {
    const redis = new RedisFalso();
    const logger = loggerFalso();
    const cache = new CacheAside(redis as never, logger as unknown as AppLogger, 120, false);

    const resultado = await cache.getOrSet('chave:3', async () => 'y');

    expect(resultado.outcome).toBe('bypass');
    expect(redis.get).not.toHaveBeenCalled();
  });
});
