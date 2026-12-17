import 'server-only';
import { db } from '@/lib/db';

export interface AdjusterReportRow {
  folio: number;
  date: Date;
  turno: string;
  adjusterName: string | null;
  partNumber: string | null;
  scrapQty: number;
  startedAt: Date | null;
  finishedAt: Date | null;
  adjustmentMinutes: number | null;
  defectReason: string | null;
  activities: string | null;
}

export interface AdjusterReportFilters {
  turno?: string;
  from?: string; // YYYY-MM-DD
  to?: string;   // YYYY-MM-DD
  adjusterId?: string;
  partNumber?: string;
}

export async function getAdjusterReport(filters: AdjusterReportFilters): Promise<AdjusterReportRow[]> {
  const where: string[] = ["status in ('en_proceso', 'terminada', 'cerrada')"];
  const params: unknown[] = [];

  if (filters.turno) {
    params.push(filters.turno);
    where.push(`turno = $${params.length}`);
  }
  if (filters.adjusterId) {
    params.push(filters.adjusterId);
    where.push(`responsible_id = $${params.length}`);
  }
  if (filters.partNumber) {
    params.push(`%${filters.partNumber.replace(/[%_\\]/g, '\\$&')}%`);
    where.push(`coalesce(part_number, '') ilike $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    where.push(`(coalesce(started_at, requested_at) at time zone 'America/Mexico_City')::date >= $${params.length}::date`);
  }
  if (filters.to) {
    params.push(filters.to);
    where.push(`(coalesce(started_at, requested_at) at time zone 'America/Mexico_City')::date <= $${params.length}::date`);
  }

  return db.query<AdjusterReportRow>(
    `select folio,
            coalesce(started_at, requested_at) as date,
            turno,
            responsible_name as "adjusterName",
            part_number as "partNumber",
            scrap_qty as "scrapQty",
            started_at as "startedAt",
            finished_at as "finishedAt",
            case
              when started_at is not null and finished_at is not null and finished_at >= started_at
              then round(extract(epoch from (finished_at - started_at)) / 60.0)::int
              else null
            end as "adjustmentMinutes",
            defect_reason as "defectReason",
            activities
       from work_orders
      where ${where.join(' and ')}
      order by coalesce(started_at, requested_at) desc, folio desc
      limit 500`,
    params,
  );
}