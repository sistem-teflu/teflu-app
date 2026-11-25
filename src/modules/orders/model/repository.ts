import 'server-only';
import type { Queryable } from '@/lib/db';
import { db } from '@/lib/db';
import type { HistoryEntry, OrderPatch, OrderStatus, WorkOrder } from './types';

// =====================================================================
// MODELO — repositorio: el ÚNICO lugar con SQL de la tabla work_orders.
// Todo es parametrizado ($1, $2…) para evitar inyección SQL.
// Para agregar una columna: añádela a ORDER_COLUMNS, a UPDATABLE y a types.ts.
// =====================================================================

/** Columnas de work_orders con alias camelCase (así no hace falta un "mapper"). */
const ORDER_COLUMNS = `
  folio, status,
  requester_name as "requesterName", requested_by as "requestedBy", requested_at as "requestedAt",
  machine_code as "machineCode", proceso, turno, stop_cause as "stopCause", description,
  responsible_id as "responsibleId", responsible_name as "responsibleName",
  started_at as "startedAt", finished_at as "finishedAt", activities, parts, signatures,
  cancel_reason as "cancelReason", version, created_at as "createdAt", updated_at as "updatedAt"`;

/** Campos actualizables → columna SQL (json: true = se guarda como JSONB). */
const UPDATABLE: Record<keyof OrderPatch, { column: string; json?: boolean }> = {
  status: { column: 'status' },
  requesterName: { column: 'requester_name' },
  machineCode: { column: 'machine_code' },
  proceso: { column: 'proceso' },
  turno: { column: 'turno' },
  stopCause: { column: 'stop_cause' },
  description: { column: 'description' },
  responsibleId: { column: 'responsible_id' },
  responsibleName: { column: 'responsible_name' },
  startedAt: { column: 'started_at' },
  finishedAt: { column: 'finished_at' },
  activities: { column: 'activities' },
  parts: { column: 'parts', json: true },
  signatures: { column: 'signatures', json: true },
  cancelReason: { column: 'cancel_reason' },
};

export interface OrderFilters {
  q?: string;
  status?: OrderStatus;
  /** Si viene, solo órdenes creadas por este usuario (rol con 'orders:read_own'). */
  ownerId?: string;
  page: number;
  pageSize: number;
}

/**
 * Lista órdenes con filtros y paginación. Devuelve las filas de la página y el total.
 * La búsqueda `q` acepta folio exacto o texto en máquina / solicitante / descripción.
 */
export async function listOrders(filters: OrderFilters): Promise<{ rows: WorkOrder[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };

  if (filters.ownerId) add('requested_by = ?', filters.ownerId);
  if (filters.status) add('status = ?', filters.status);
  if (filters.q) {
    const like = `%${filters.q.replace(/[%_\\]/g, '\\$&')}%`;
    params.push(like);
    const likeIdx = params.length;
    const asFolio = /^\d+$/.test(filters.q) ? Number(filters.q) : null;
    if (asFolio !== null && asFolio < 2147483647) {
      params.push(asFolio);
      where.push(
        `(folio = $${params.length} or machine_code ilike $${likeIdx} or requester_name ilike $${likeIdx} or description ilike $${likeIdx})`,
      );
    } else {
      where.push(`(machine_code ilike $${likeIdx} or requester_name ilike $${likeIdx} or description ilike $${likeIdx})`);
    }
  }

  const whereSql = where.length ? `where ${where.join(' and ')}` : '';
  const [{ total } = { total: 0 }] = await db.query<{ total: number }>(
    `select count(*)::int as total from work_orders ${whereSql}`,
    params,
  );
  const rows = await db.query<WorkOrder>(
    `select ${ORDER_COLUMNS} from work_orders ${whereSql}
      order by folio desc
      limit ${Math.floor(filters.pageSize)} offset ${Math.floor((filters.page - 1) * filters.pageSize)}`,
    params,
  );
  return { rows, total };
}

/**
 * Obtiene una orden por folio.
 * `lock: true` agrega FOR UPDATE (úsalo dentro de una transacción antes de modificarla).
 */
export async function getOrder(client: Queryable, folio: number, options: { lock?: boolean } = {}): Promise<WorkOrder | null> {
  const rows = await client.query<WorkOrder>(
    `select ${ORDER_COLUMNS} from work_orders where folio = $1 ${options.lock ? 'for update' : ''}`,
    [folio],
  );
  return rows[0] ?? null;
}

/** Datos para crear una orden nueva (el folio lo asigna la base de datos). */
export interface NewOrder {
  requesterName: string;
  requestedBy: string;
  machineCode: string;
  proceso: string;
  turno: string;
  stopCause: boolean;
  description: string;
}

/** Inserta una orden en estado "abierta" y la devuelve (con su folio). */
export async function insertOrder(client: Queryable, data: NewOrder): Promise<WorkOrder> {
  const rows = await client.query<WorkOrder>(
    `insert into work_orders (requester_name, requested_by, machine_code, proceso, turno, stop_cause, description)
     values ($1, $2, $3, $4, $5, $6, $7)
     returning ${ORDER_COLUMNS}`,
    [data.requesterName, data.requestedBy, data.machineCode, data.proceso, data.turno, data.stopCause, data.description],
  );
  return rows[0]!;
}

/**
 * Actualiza campos de una orden con bloqueo optimista: solo si `version` coincide.
 * Devuelve la orden actualizada, o null si alguien la modificó antes (conflicto).
 */
export async function updateOrder(
  client: Queryable,
  folio: number,
  expectedVersion: number,
  patch: OrderPatch,
): Promise<WorkOrder | null> {
  const sets: string[] = [];
  const params: unknown[] = [folio, expectedVersion];

  for (const [key, value] of Object.entries(patch)) {
    const def = UPDATABLE[key as keyof OrderPatch];
    if (!def) throw new Error(`Campo no actualizable: ${key}`);
    params.push(def.json ? JSON.stringify(value ?? null) : (value ?? null));
    sets.push(`${def.column} = $${params.length}${def.json ? '::jsonb' : ''}`);
  }
  sets.push('version = version + 1', 'updated_at = now()');

  const rows = await client.query<WorkOrder>(
    `update work_orders set ${sets.join(', ')} where folio = $1 and version = $2 returning ${ORDER_COLUMNS}`,
    params,
  );
  return rows[0] ?? null;
}

/** Historial de cambios de una orden (más reciente primero), leído de la bitácora de auditoría. */
export async function listHistory(folio: number): Promise<HistoryEntry[]> {
  return db.query<HistoryEntry>(
    `select id::int as id, action, actor_id as "actorId", actor_name as "actorName", changes, meta, created_at as "createdAt"
       from audit_log
      where entity = 'work_order' and entity_id = $1
      order by seq desc`,
    [String(folio)],
  );
}

/** Conteo de órdenes por estatus (para el dashboard). `ownerId` limita a las propias. */
export async function countByStatus(ownerId?: string): Promise<Record<OrderStatus, number>> {
  const rows = await db.query<{ status: OrderStatus; count: number }>(
    `select status, count(*)::int as count from work_orders ${ownerId ? 'where requested_by = $1' : ''} group by status`,
    ownerId ? [ownerId] : [],
  );
  const result: Record<OrderStatus, number> = { abierta: 0, en_proceso: 0, terminada: 0, cerrada: 0, cancelada: 0 };
  for (const row of rows) result[row.status] = row.count;
  return result;
}

/** Usuarios que pueden ser responsables de ajuste (activos, rol técnico o admin). */
export async function listAssignableUsers(): Promise<Array<{ id: string; name: string }>> {
  return db.query<{ id: string; name: string }>(
    `select id, name from users where active = true and role in ('tecnico', 'admin') order by name`,
  );
}

/** Valores activos de un catálogo (para los <select> de los formularios). */
export async function listCatalog(type: string): Promise<Array<{ code: string; label: string }>> {
  return db.query<{ code: string; label: string }>(
    `select code, label from catalogs where type = $1 and active = true order by sort, code`,
    [type],
  );
}
