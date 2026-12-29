import 'server-only';
import { db } from '@/lib/db';
import type { ComponentCode } from '@/modules/production/model/components';

export interface ToolingLifeRow {
  toolingId: number;
  toolingCode: string;
  toolingName: string;
  component: ComponentCode;
  totalPieces: number;
  piecesSinceChange: number;
  changesCount: number;
  avgPiecesPerChange: number | null;
  latestThicknessMm: number | null;
  lastCaptureAt: Date | null;
}

export async function getToolingLifeReport(toolingId?: number): Promise<ToolingLifeRow[]> {
  const params: unknown[] = [];
  const where = toolingId ? (params.push(toolingId), `where t.id = $1`) : '';

  return db.query<ToolingLifeRow>(
    `with events as (
      select tp.tooling_id,
              i.component,
              c.pieces,
              i.had_change,
              i.thickness_mm,
              c.created_at,
              max(case when i.had_change then c.created_at end)
                over (partition by tp.tooling_id, i.component) as last_change_at
        from component_capture_items i
        join component_captures c on c.id = i.capture_id
        join tooling_part_numbers tp on tp.part_number = c.part_number
        join toolings t_match
          on t_match.id = tp.tooling_id
        and split_part(upper(t_match.code), '-', 1) = replace(upper(c.machine_code), '-', '')
    ),
    latest_thickness as (
      select distinct on (tooling_id, component)
              tooling_id,
              component,
              thickness_mm::float8 as latest_thickness_mm
        from events
        where thickness_mm is not null
        order by tooling_id, component, created_at desc
    )
    select t.id as "toolingId",
            t.code as "toolingCode",
            t.name as "toolingName",
            e.component,
            coalesce(sum(e.pieces), 0)::int as "totalPieces",
            coalesce(
              sum(e.pieces) filter (where e.last_change_at is null or e.created_at > e.last_change_at),
              0
            )::int as "piecesSinceChange",
            count(*) filter (where e.had_change)::int as "changesCount",
            case
              when count(*) filter (where e.had_change) > 0
              then round(sum(e.pieces)::numeric / count(*) filter (where e.had_change))::int
              else null
            end as "avgPiecesPerChange",
            lt.latest_thickness_mm as "latestThicknessMm",
            max(e.created_at) as "lastCaptureAt"
       from toolings t
       join events e on e.tooling_id = t.id
       left join latest_thickness lt
         on lt.tooling_id = t.id and lt.component = e.component
      ${where}
      group by t.id, t.code, t.name, e.component, lt.latest_thickness_mm
      order by t.code asc, e.component asc`,
    params,
  );
}