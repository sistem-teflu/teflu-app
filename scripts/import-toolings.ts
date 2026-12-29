import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('Error: Falta la variable DATABASE_URL.');
  process.exit(1);
}

const fileArg = process.argv[2] ?? 'data/herramentales.csv';
const filePath = resolve(process.cwd(), fileArg);

/** Parser CSV que respeta saltos de línea dentro de comillas dobles. */
function parseCsv(content: string): string[][] {
  const clean = content.replace(/^\uFEFF/, '');
  const firstLineEnd = clean.indexOf('\n');
  const firstLine = firstLineEnd === -1 ? clean : clean.slice(0, firstLineEnd);
  const delimiter = firstLine.includes(';') ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]!;
    const next = clean[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      row.push(current.trim());
      current = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i++;
      row.push(current.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      current = '';
    } else {
      current += char;
    }
  }

  row.push(current.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

interface ParsedTooling {
  code: string;
  partNumbers: string[];
}

function loadToolings(path: string): ParsedTooling[] {
  const raw = readFileSync(path, 'utf8');
  const rows = parseCsv(raw);
  if (rows.length < 2) {
    throw new Error('El CSV debe tener encabezados y al menos una fila de datos.');
  }

  const byCode = new Map<string, Set<string>>();

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i]!;
    // Quita espacios extras y cualquier punto final usado para duplicar etiquetas
    const code = (cols[0] ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.+$/, '');
    const rawParts = (cols[1] ?? '').trim();

    if (!code) continue;

    const existing = byCode.get(code) ?? new Set<string>();
    for (const part of rawParts.split(/[/\r\n]+/)) {
      const cleaned = part.replace(/\s+/g, '').trim();
      if (cleaned) existing.add(cleaned);
    }
    byCode.set(code, existing);
  }

  return Array.from(byCode.entries()).map(([code, parts]) => ({
    code,
    partNumbers: Array.from(parts),
  }));
}

async function main() {
  const toolings = loadToolings(filePath);
  if (toolings.length === 0) {
    console.error('No se encontraron herramentales válidos en el archivo.');
    process.exit(1);
  }

  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();

  let toolingCount = 0;
  let linkCount = 0;
  const overwritten: Array<{ partNumber: string; from: string; to: string }> = [];
  const seenParts = new Map<string, string>();

  try {
    await client.query('begin');

    for (const item of toolings) {
      const res = await client.query<{ id: number }>(
        `insert into toolings (code, name, active)
          values ($1, $1, true)
          on conflict (code) do update set active = true, updated_at = now()
          returning id`,
        [item.code],
      );
      const toolingId = res.rows[0]!.id;
      toolingCount++;

      for (const pn of item.partNumbers) {
        const prev = seenParts.get(pn);
        if (prev && prev !== item.code) {
          overwritten.push({ partNumber: pn, from: prev, to: item.code });
        }
        seenParts.set(pn, item.code);

        await client.query(
          `insert into tooling_part_numbers (part_number, tooling_id)
          values ($1, $2)
          on conflict (part_number, tooling_id) do nothing`,
          [pn, toolingId],
        );
        linkCount++;
      }
    }

    await client.query('commit');
    console.log(`✓ Importación completada: ${toolingCount} herramental(es), ${linkCount} vínculo(s) procesados.`);

    if (overwritten.length > 0) {
      console.warn(`\n⚠ ${overwritten.length} vínculo(s) compartieron un N/P que ya existía en otro herramental:`);
      for (const w of overwritten) {
        console.warn(`  - ${w.partNumber}: ${w.from} → sobrescrito por ${w.to}`);
      }
    }
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error al importar herramentales:', err);
  process.exit(1);
});