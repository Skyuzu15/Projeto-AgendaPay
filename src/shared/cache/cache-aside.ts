import type { Redis } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';

export type CacheOutcome = 'hit' | 'miss' | 'invalidation' | 'bypass' | 'error';

export interface CacheResult<T> {
  valor: T;
  outcome: CacheOutcome;
  cacheKey: string;
  durationMs: number;
}

export interface CacheAsideOptions {
  ttlSeconds?: number;
  bypass?: boolean;
}

export interface CacheAsideLogger {
  info: AppLogger['info'];
  warn: AppLogger['warn'];
  error: AppLogger['error'];
}

/**
 * Cache-aside: a aplicacao le do cache e, em caso de ausencia, carrega da
 * fonte de verdade e grava o resultado. Falhas de cache nao derrubam a
 * requisicao; o acesso direto a fonte de verdade e registrado como bypass.
 */
export class CacheAside {
  constructor(
    private readonly redis: Redis,
    private readonly logger: CacheAsideLogger,
    private readonly ttlPadraoSegundos: number,
    private readonly habilitado: boolean
  ) {}

  async getOrSet<T>(
    cacheKey: string,
    loader: () => Promise<T>,
    options: CacheAsideOptions = {}
  ): Promise<CacheResult<T>> {
    const startedAt = process.hrtime.bigint();
    const ttl = options.ttlSeconds ?? this.ttlPadraoSegundos;

    if (!this.habilitado || options.bypass) {
      const valor = await loader();
      this.registrar('bypass', cacheKey, startedAt);
      return { valor, outcome: 'bypass', cacheKey, durationMs: this.elapsed(startedAt) };
    }

    try {
      const bruto = await this.redis.get(cacheKey);
      if (bruto !== null) {
        this.registrar('hit', cacheKey, startedAt);
        return {
          valor: JSON.parse(bruto) as T,
          outcome: 'hit',
          cacheKey,
          durationMs: this.elapsed(startedAt)
        };
      }
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          cacheKey,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao ler o cache; seguindo para a fonte de verdade'
      );
      const valor = await loader();
      return { valor, outcome: 'error', cacheKey, durationMs: this.elapsed(startedAt) };
    }

    const valor = await loader();

    try {
      await this.redis.set(cacheKey, JSON.stringify(valor), 'EX', ttl);
      this.registrar('miss', cacheKey, startedAt, { ttlSeconds: ttl });
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          cacheKey,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao gravar no cache'
      );
      return { valor, outcome: 'error', cacheKey, durationMs: this.elapsed(startedAt) };
    }

    return { valor, outcome: 'miss', cacheKey, durationMs: this.elapsed(startedAt) };
  }

  async invalidate(cacheKey: string): Promise<void> {
    try {
      await this.redis.del(cacheKey);
      this.logger.info(
        { message: 'cache.operation', outcome: 'invalidation', cacheKey },
        'chave de cache invalidada'
      );
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          cacheKey,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao invalidar a chave de cache'
      );
    }
  }

  async invalidateByPrefix(prefixo: string): Promise<number> {
    let removidas = 0;
    try {
      let cursor = '0';
      do {
        const [proximo, chaves] = await this.redis.scan(
          cursor,
          'MATCH',
          prefixo + '*',
          'COUNT',
          100
        );
        cursor = proximo;
        if (chaves.length > 0) {
          removidas += await this.redis.del(...chaves);
        }
      } while (cursor !== '0');
      this.logger.info(
        { message: 'cache.operation', outcome: 'invalidation', prefixo, removidas },
        'chaves de cache invalidadas por prefixo'
      );
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          prefixo,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao invalidar chaves por prefixo'
      );
    }
    return removidas;
  }

  private registrar(
    outcome: CacheOutcome,
    cacheKey: string,
    startedAt: bigint,
    extra: Record<string, unknown> = {}
  ): void {
    this.logger.info(
      {
        message: 'cache.operation',
        outcome,
        cacheKey,
        durationMs: this.elapsed(startedAt),
        ...extra
      },
      'operação de cache'
    );
  }

  private elapsed(startedAt: bigint): number {
    return Math.round((Number(process.hrtime.bigint() - startedAt) / 1_000_000) * 100) / 100;
  }
}
