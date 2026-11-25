// Aplica las migraciones SQL de db/migrations en orden. Uso:  npm run db:migrate
// Es idempotente: lleva el control en la tabla schema_migrations y solo corre las pendientes.
// Cada archivo se ejecuta dentro de una transacción (si falla, no queda a medias).

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

/** Punto de entrada del script. */
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL (crea .env.local a partir de .env.example).');

  const pool = new Pool({ connectionString: url });
  const dir = join(process.cwd(), 'db', 'migrations');
  const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

  try {
    await pool.query(
      `create table if not exists schema_migrations (
         name text primary key,
         applied_at timestamptz not null default now()
       )`,
    );
    const applied = new Set((await pool.query('select name from schema_migrations')).rows.map((r) => r.name as string));

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`· ${file} (ya aplicada)`);
        continue;
      }
      const client = await pool.connect();
      try {
        await client.query('begin');
        await client.query(readFileSync(join(dir, file), 'utf8'));
        await client.query('insert into schema_migrations (name) values ($1)', [file]);
        await client.query('commit');
        console.log(`✓ ${file} aplicada`);
      } catch (error) {
        await client.query('rollback').catch(() => undefined);
        throw new Error(`Falló ${file}: ${(error as Error).message}`);
      } finally {
        client.release();
      }
    }
    console.log('Migraciones al día.');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
