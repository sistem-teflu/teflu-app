import 'server-only';
import { db } from '@/lib/db';

// =====================================================================
// MODELO (Administración) — lectura de la bitácora global de auditoría.
// La bitácora es de solo lectura: aquí NO hay inserciones (las hace writeAudit en cada operación).
// =====================================================================

export interface AuditRow {
  id: number;
  seq: number;
  entity: string;
  entityId: string;
  action: string;
  actorName: string;
  meta: Record<string, unknown>;
  createdAt: Date;
}

export interface AuditFilters {
  entity?: string;
  q?: string;
  page: number;
  pageSize: number;
}

/** Lista la bitácora (más reciente primero) con filtros por entidad y búsqueda por actor/identificador. */
export async function listAudit(filters: AuditFilters): Promise<{ rows: AuditRow[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (filters.entity) {
    params.push(filters.entity);
    where.push(`entity = $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q.replace(/[%_\\]/g, '\\$&')}%`);
    where.push(`(actor_name ilike $${params.length} or entity_id ilike $${params.length} or action ilike $${params.length})`);
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : '';

  const [{ total } = { total: 0 }] = await db.query<{ total: number }>(
    `select count(*)::int as total from audit_log ${whereSql}`,
    params,
  );
  const rows = await db.query<AuditRow>(
    `select id::int as id, seq::int as seq, entity, entity_id as "entityId", action,
            actor_name as "actorName", meta, created_at as "createdAt"
       from audit_log ${whereSql}
      order by seq desc
      limit ${Math.floor(filters.pageSize)} offset ${Math.floor((filters.page - 1) * filters.pageSize)}`,
    params,
  );
  return { rows, total };
}

/**
 * Verifica la cadena de hashes de toda la bitácora.
 * Devuelve null si está íntegra, o el número de secuencia del primer registro alterado.
 * Recorre toda la tabla: úsala bajo demanda, no en cada carga de página.
 */
export async function verifyAuditChain(): Promise<number | null> {
  const [row] = await db.query<{ broken: string | null }>('select verify_audit_chain()::text as broken');
  return row?.broken ? Number(row.broken) : null;
}
