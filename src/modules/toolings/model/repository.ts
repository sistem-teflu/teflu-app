import 'server-only';
import { AppError } from '@/lib/action';
import { db } from '@/lib/db';

export interface ToolingRow {
  id: number;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  partNumbers: string[];
}

export async function listToolings(): Promise<ToolingRow[]> {
  return db.query<ToolingRow>(
    `select t.id,
            t.code,
            t.name,
            t.description,
            t.active,
            coalesce(
              array_agg(tp.part_number order by tp.part_number)
                filter (where tp.part_number is not null),
              '{}'
            ) as "partNumbers"
       from toolings t
       left join tooling_part_numbers tp on tp.tooling_id = t.id
      group by t.id
      order by t.active desc, t.code asc`,
  );
}

export async function createTooling(input: {
  code: string;
  name: string;
  description?: string | null;
}): Promise<void> {
  try {
    await db.query(
      `insert into toolings (code, name, description) values ($1, $2, $3)`,
      [input.code, input.name, input.description ?? null],
    );
  } catch (err) {
    if ((err as { code?: string })?.code === '23505') {
      throw new AppError('conflict', `Ya existe un herramental con el código "${input.code}".`);
    }
    throw err;
  }
}

export async function assignPartNumbersToTooling(toolingId: number, partNumbers: string[]): Promise<void> {
  const unique = Array.from(new Set(partNumbers.map((p) => p.trim()).filter(Boolean)));
  await db.transaction(async (client) => {
    // Quita los vínculos previos que ya no estén seleccionados para este herramental
    await client.query('delete from tooling_part_numbers where tooling_id = $1', [toolingId]);
    for (const pn of unique) {
      await client.query(
        `insert into tooling_part_numbers (part_number, tooling_id)
         values ($1, $2)
         on conflict (part_number) do update set tooling_id = excluded.tooling_id`,
        [pn, toolingId],
      );
    }
  });
}