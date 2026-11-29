import { Redis, type RedisOptions } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';

export interface RedisConectado {
  cliente: Redis;
  publisher: Redis;
  subscriber: Redis;
}

export function createRedisClients(
  url: string,
  logger: AppLogger
): RedisConectado {
  const base: RedisOptions = {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    retryStrategy: (tentativa) => Math.min(tentativa * 200, 2_000)
  };

  const cliente = new Redis(url, base);
  const publisher = new Redis(url, base);
  const subscriber = new Redis(url, base);

  for (const [nome, conexao] of [
    ['cache', cliente],
    ['publisher', publisher],
    ['subscriber', subscriber]
  ] as const) {
    conexao.on('error', (erro: Error) => {
      logger.warn(
        { message: 'redis.error', origem: nome, erro: erro.message },
        'erro de conexão com o Redis'
      );
    });
    conexao.on('ready', () => {
      logger.info({ message: 'redis.ready', origem: nome }, 'Redis pronto');
    });
  }

  return { cliente, publisher, subscriber };
}
