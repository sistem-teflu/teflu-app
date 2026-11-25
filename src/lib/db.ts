import 'server-only';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

// Neon usa WebSockets para soportar transacciones desde Node.
neonConfig.webSocketConstructor = ws;

/** Contrato mínimo para ejecutar SQL. Lo cumplen tanto `db` como una transacción (`tx`). */
export interface Queryable {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

export interface Database extends Queryable {
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
}

// Un solo Pool por proceso (se guarda en globalThis para sobrevivir al hot-reload de desarrollo).
const globalForDb = globalThis as unknown as { __pool?: Pool };

/**
 * Devuelve el Pool de conexiones, creándolo la primera vez.
 * Falla con un mensaje claro si falta DATABASE_URL.
 */
function getPool(): Pool {
  if (!globalForDb.__pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Falta la variable de entorno DATABASE_URL.');
    globalForDb.__pool = new Pool({ connectionString: url, max: 5 });
  }
  return globalForDb.__pool;
}

/**
 * Acceso a la base de datos.
 *  - `db.query(sql, params)`: ejecuta una consulta parametrizada y devuelve las filas.
 *  - `db.transaction(fn)`: ejecuta `fn` dentro de BEGIN/COMMIT (ROLLBACK si lanza error).
 *
 * IMPORTANTE: siempre usa parámetros ($1, $2…) y nunca concatenes valores del usuario en el SQL.
 */
export const db: Database = {
  async query<T>(text: string, params: unknown[] = []): Promise<T[]> {
    const result = await getPool().query(text, params);
    return result.rows as T[];
  },

  async transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T> {
    const client = await getPool().connect();
    const tx: Queryable = {
      async query<R>(text: string, params: unknown[] = []): Promise<R[]> {
        const result = await client.query(text, params);
        return result.rows as R[];
      },
    };
    try {
      await client.query('begin');
      const result = await fn(tx);
      await client.query('commit');
      return result;
    } catch (error) {
      await client.query('rollback').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  },
};
