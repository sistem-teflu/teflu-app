import 'server-only';
import { db } from '@/lib/db';
import type { ProductionLog } from './types';

const COLUMNS = `
  id,
  componente,
  machine_code as "machineCode",
  pieces,
  had_change as "hadChange",
  comments,
  turno,
  adjuster_id as "adjusterId",
  adjuster_name as "adjusterName",
  created_at as "createdAt"
`;

export interface ProductionFilters {
  q?: string;
  turno?: string;
  page: number;
  pageSize: number;
}

export async function listProductionLogs(
  filters: ProductionFilters,
): Promise<{ rows: ProductionLog[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (filters.turno) {
    params.push(filters.turno);
    where.push(`turno = $${params.length}`);
  }

  if (filters.q) {
    const like = `%${filters.q.replace(/[%_\\]/g, '\\$&')}%`;
    params.push(like);
    const idx = params.length;
    where.push(
      `(componente ilike $${idx} or machine_code ilike $${idx} or adjuster_name ilike $${idx} or coalesce(comments, '') ilike $${idx})`,
    );
  }

  const whereSql = where.length ? `where ${where.join(' and ')}` : '';
  const [{ total } = { total: 0 }] = await db.query<{ total: number }>(
    `select count(*)::int as total from production_logs ${whereSql}`,
    params,
  );

  const rows = await db.query<ProductionLog>(
    `select ${COLUMNS} from production_logs ${whereSql}
      order by created_at desc, id desc
      limit ${Math.floor(filters.pageSize)} offset ${Math.floor((filters.page - 1) * filters.pageSize)}`,
    params,
  );

  return { rows, total };
}

export interface NewProductionLog {
  componente: string;
  machineCode: string;
  pieces: number;
  hadChange: boolean;
  comments: string | null;
  turno: string;
  adjusterId: string;
  adjusterName: string;
}

export async function insertProductionLog(data: NewProductionLog): Promise<ProductionLog> {
  const rows = await db.query<ProductionLog>(
    `insert into production_logs
       (componente, machine_code, pieces, had_change, comments, turno, adjuster_id, adjuster_name)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     returning ${COLUMNS}`,
    [
      data.componente,
      data.machineCode,
      data.pieces,
      data.hadChange,
      data.comments,
      data.turno,
      data.adjusterId,
      data.adjusterName,
    ],
  );
  return rows[0]!;
}

export async function deleteProductionLog(id: number): Promise<boolean> {
  const rows = await db.query<{ id: number }>(
    'delete from production_logs where id = $1 returning id',
    [id],
  );
  return rows.length > 0;
}