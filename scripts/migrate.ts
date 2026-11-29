import 'dotenv/config';
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createPool } from '../src/shared/database/pool.js';
import { loadEnv } from '../src/config/env.js';

const env = loadEnv();
const pool = createPool(env.DATABASE_URL, 2);
const diretorio = resolve(process.cwd(), 'docker/postgres/init');

async function main(): Promise<void> {
  await pool.query(
    'CREATE TABLE IF NOT EXISTS public.schema_migrations (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())'
  );

  const arquivos = (await readdir(diretorio))
    .filter((arquivo) => arquivo.endsWith('.sql'))
    .sort();

  for (const arquivo of arquivos) {
    const jaAplicada = await pool.query(
      'SELECT 1 FROM public.schema_migrations WHERE nome = $1',
      [arquivo]
    );
    if (jaAplicada.rowCount && jaAplicada.rowCount > 0) {
      continue;
    }
    const sql = await readFile(join(diretorio, arquivo), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO public.schema_migrations (nome) VALUES ($1)',
        [arquivo]
      );
      await client.query('COMMIT');
      process.stdout.write('migracao aplicada: ' + arquivo + '\n');
    } catch (erro) {
      await client.query('ROLLBACK');
      throw erro;
    } finally {
      client.release();
    }
  }
}

main()
  .then(async () => {
    await pool.end();
  })
  .catch(async (erro: unknown) => {
    process.stderr.write(
      'falha na migracao: ' +
        (erro instanceof Error ? erro.message : String(erro)) +
        '\n'
    );
    await pool.end();
    process.exit(1);
  });
