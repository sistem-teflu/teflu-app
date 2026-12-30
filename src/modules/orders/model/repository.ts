import 'server-only';
import type { Queryable } from '@/lib/db';
import { db } from '@/lib/db';
import type { OrderPatch, OrderStatus, WorkOrder } from './types';

const ORDER_COLUMNS = `
  folio, status,
  requester_name as "requesterName", requested_by as "requestedBy", requested_at as "requestedAt",
  machine_code as "machineCode", proceso, part_number as "partNumber", turno, stop_cause as "stopCause", description,
  responsible_id as "responsibleId", responsible_name as "responsibleName",
  started_at as "startedAt", finished_at as "finishedAt", activities, parts,
  scrap_qty as "scrapQty", defect_reason as "defectReason", signatures,
  cancel_reason as "cancelReason", version, created_at as "createdAt", updated_at as "updatedAt"`;

const UPDATABLE: Record<keyof OrderPatch, { column: string; json?: boolean }> = {
  status: { column: 'status' },
  requesterName: { column: 'requester_name' },
  machineCode: { column: 'machine_code' },
  proceso: { column: 'proceso' },
  partNumber: { column: 'part_number' },
  turno: { column: 'turno' },
  stopCause: { column: 'stop_cause' },
  description: { column: 'description' },
  responsibleId: { column: 'responsible_id' },
  responsibleName: { column: 'responsible_name' },
  startedAt: { column: 'started_at' },
  finishedAt: { column: 'finished_at' },
  activities: { column: 'activities' },
  parts: { column: 'parts', json: true },
  scrapQty: { column: 'scrap_qty' },
  defectReason: { column: 'defect_reason' },
  signatures: { column: 'signatures', json: true },
  cancelReason: { column: 'cancel_reason' },
};

export interface OrderFilters {
  q?: string;
  status?: OrderStatus;
  statuses?: readonly OrderStatus[];
  ownerId?: string;
  page: number;
  pageSize: number;
}

export async function listOrders(filters: OrderFilters): Promise<{ rows: WorkOrder[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };

  if (filters.ownerId) add('requested_by = ?', filters.ownerId);
  if (filters.status) add('status = ?', filters.status);
  if (filters.statuses && filters.statuses.length > 0) add('status = any(?::text[])', filters.statuses);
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

export async function getOrder(client: Queryable, folio: number, options: { lock?: boolean } = {}): Promise<WorkOrder | null> {
  const rows = await client.query<WorkOrder>(
    `select ${ORDER_COLUMNS} from work_orders where folio = $1 ${options.lock ? 'for update' : ''}`,
    [folio],
  );
  return rows[0] ?? null;
}

export interface NewOrder {
  requesterName: string;
  requestedBy: string;
  machineCode: string;
  proceso: string;
  turno: string;
  partNumber?: string | null;
  stopCause: boolean;
  description: string;
}

export async function insertOrder(client: Queryable, data: NewOrder): Promise<WorkOrder> {
  const rows = await client.query<WorkOrder>(
    `insert into work_orders (requester_name, requested_by, machine_code, proceso, turno, part_number, stop_cause, description)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     returning ${ORDER_COLUMNS}`,
    [
      data.requesterName,
      data.requestedBy,
      data.machineCode,
      data.proceso,
      data.turno,
      data.partNumber ?? null,
      data.stopCause,
      data.description,
    ],
  );
  return rows[0]!;
}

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

export async function countByStatus(ownerId?: string): Promise<Record<OrderStatus, number>> {
  const rows = await db.query<{ status: OrderStatus; count: number }>(
    `select status, count(*)::int as count from work_orders ${ownerId ? 'where requested_by = $1' : ''} group by status`,
    ownerId ? [ownerId] : [],
  );
  const result: Record<OrderStatus, number> = { abierta: 0, en_proceso: 0, terminada: 0, cerrada: 0, cancelada: 0 };
  for (const row of rows) result[row.status] = row.count;
  return result;
}

export async function listAssignableUsers(): Promise<Array<{ id: string; name: string }>> {
  return db.query<{ id: string; name: string }>(
    `select id, name from users where active = true and role in ('tecnico', 'admin') order by name`,
  );
}

export async function listCatalog(type: string): Promise<Array<{ code: string; label: string }>> {
  return db.query<{ code: string; label: string; processCode: string | null }>(
    `select code, label, process_code as "processCode"
      from catalogs
      where type = $1
        and active = true
      order by sort, label asc`,
    [type],
  );
}

export async function listMachinesByProcess(processCode: string) {
  return db.query<{ code: string; label: string }>(
    `select code, label
      from catalogs
      where type = 'maquina'
        and active = true
        and lower(process_code) = lower($1)
      order by sort, label asc`,
    [processCode],
  );
}