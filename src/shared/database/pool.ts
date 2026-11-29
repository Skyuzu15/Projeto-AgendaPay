import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { BancoIndisponivelError } from '../errors/concrete-errors.js';

export function createPool(connectionString: string, max: number): Pool {
  const pool = new Pool({
    connectionString,
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000
  });
  pool.on('error', (erro) => {
    // eslint-disable-next-line no-console
    console.error('pool.postgresql.error', { mensagem: erro.message });
  });
  return pool;
}

export async function query<T extends QueryResultRow>(
  pool: Pool,
  text: string,
  values: readonly unknown[] = []
): Promise<T[]> {
  try {
    const result = await pool.query<T>(text, values as unknown[]);
    return result.rows;
  } catch (erro) {
    throw new BancoIndisponivelError('query', erro);
  }
}

export async function withTransaction<T>(
  pool: Pool,
  operacao: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await operacao(client);
    await client.query('COMMIT');
    return resultado;
  } catch (erro) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw erro;
  } finally {
    client.release();
  }
}
