import type { Queryable } from '@/lib/db';

/** Cambios de un registro: { campo: { from: valorAnterior, to: valorNuevo } }. */
export type FieldChanges = Record<string, { from: unknown; to: unknown }>;

/** Quién realizó la acción. `id` es null para eventos sin sesión (ej. intento de login fallido). */
export interface AuditActor {
  id: string | null;
  name: string;
}

export interface AuditEntryInput {
  entity: 'work_order' | 'user' | 'catalog' | 'auth' | string;
  entityId: string | number;
  action: string;
  actor: AuditActor;
  changes?: FieldChanges;
  meta?: Record<string, unknown>;
}

/**
 * Normaliza un valor para poder compararlo de forma estable:
 *  - Date → ISO string, undefined → null
 *  - objetos → mismas llaves ordenadas alfabéticamente (así {a,b} y {b,a} son iguales)
 */
export function normalizeValue(value: unknown): unknown {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => [k, normalizeValue(v)] as const);
    return Object.fromEntries(entries);
  }
  return value;
}

/**
 * Compara dos versiones de un registro y devuelve SOLO los campos que cambiaron.
 * @param before  Estado anterior (null cuando se está creando el registro).
 * @param after   Estado nuevo.
 * @param fields  Lista de campos auditables (los demás se ignoran, ej. version/updatedAt).
 */
export function diffObjects(
  before: Record<string, unknown> | null,
  after: Record<string, unknown>,
  fields: readonly string[],
): FieldChanges {
  const changes: FieldChanges = {};
  for (const field of fields) {
    const from = normalizeValue(before ? before[field] : null);
    const to = normalizeValue(after[field]);
    if (JSON.stringify(from) !== JSON.stringify(to)) {
      changes[field] = { from, to };
    }
  }
  return changes;
}

/**
 * Inserta un registro en la bitácora de auditoría.
 * Pásale la transacción (`tx`) de la operación que se está auditando: si la operación falla,
 * el registro de auditoría también se revierte, y si tiene éxito, ambos quedan guardados juntos.
 * La tabla es append-only y con hash encadenado (ver db/migrations/001_init.sql).
 */
export async function writeAudit(db: Queryable, entry: AuditEntryInput): Promise<void> {
  await db.query(
    `insert into audit_log (entity, entity_id, action, actor_id, actor_name, changes, meta)
     values ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)`,
    [
      entry.entity,
      String(entry.entityId),
      entry.action,
      entry.actor.id,
      entry.actor.name,
      JSON.stringify(entry.changes ?? {}),
      JSON.stringify(entry.meta ?? {}),
    ],
  );
}
