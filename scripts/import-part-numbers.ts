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

const fileArg = process.argv[2] ?? 'data/part-numbers.csv';
const filePath = resolve(process.cwd(), fileArg);

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i]!;
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

interface ParsedRow {
  customer: string | null;
  machineCode: string;
  partNumber: string;
  machineType: 'principal' | 'opcional' | null;
  cycleTime: number | null;
  ratePerHour: number | null;
  line: number;
}

function loadRows(path: string): { valid: ParsedRow[]; errors: string[] } {
  const raw = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) {
    throw new Error('El archivo CSV debe tener encabezados y al menos una fila de datos.');
  }

  const headerLine = lines[0]!;
  const delimiter = headerLine.includes(';') ? ';' : ',';

  const valid: ParsedRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]!, delimiter);
    const lineNum = i + 1;

    // Rellena con "" si faltan columnas al final de la línea
    const customer = (cols[0] ?? '').trim() || null;
    const machineCode = (cols[1] ?? '').trim();
    const partNumber = (cols[2] ?? '').trim();
    const rawType = (cols[3] ?? '').trim().toLowerCase();
    const rawCycle = (cols[4] ?? '').trim();
    const rawRate = (cols[5] ?? '').trim();

    if (!machineCode || !partNumber) {
      errors.push(`Línea ${lineNum}: máquina y número de parte son obligatorios.`);
      continue;
    }

    let machineType: 'principal' | 'opcional' | null = null;
    if (rawType) {
      if (rawType !== 'principal' && rawType !== 'opcional') {
        errors.push(`Línea ${lineNum}: tipo "${rawType}" inválido (usa "principal", "opcional" o déjalo vacío).`);
        continue;
      }
      machineType = rawType;
    }

    let cycleTime: number | null = null;
    if (rawCycle) {
      const parsed = Number(rawCycle.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        errors.push(`Línea ${lineNum}: tiempo ciclo "${rawCycle}" inválido.`);
        continue;
      }
      cycleTime = parsed;
    }

    let ratePerHour: number | null = null;
    if (rawRate) {
      const parsed = Number(rawRate.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        errors.push(`Línea ${lineNum}: rate "${rawRate}" inválido.`);
        continue;
      }
      ratePerHour = parsed;
    }

    valid.push({
      customer,
      machineCode,
      partNumber,
      machineType,
      cycleTime,
      ratePerHour,
      line: lineNum,
    });
  }

  return { valid, errors };
}

async function main() {
  const { valid, errors } = loadRows(filePath);

  if (errors.length > 0) {
    console.warn(`Se encontraron ${errors.length} fila(s) con errores y serán omitidas:`);
    for (const err of errors) console.warn(`  - ${err}`);
  }

  if (valid.length === 0) {
    console.error('No hay filas válidas para importar.');
    process.exit(1);
  }

  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();

  let okCount = 0;
  try {
    await client.query('begin');

    for (const row of valid) {
      await client.query(
        `insert into part_numbers
           (customer, machine_code, part_number, machine_type, cycle_time, rate_per_hour, active)
         values ($1, $2, $3, $4, $5, $6, true)
         on conflict (part_number, machine_code) do update set
           customer = coalesce(excluded.customer, part_numbers.customer),
           machine_type = coalesce(excluded.machine_type, part_numbers.machine_type),
           cycle_time = coalesce(excluded.cycle_time, part_numbers.cycle_time),
           rate_per_hour = coalesce(excluded.rate_per_hour, part_numbers.rate_per_hour),
           active = true,
           updated_at = now()`,
        [row.customer, row.machineCode, row.partNumber, row.machineType, row.cycleTime, row.ratePerHour],
      );
      okCount++;
    }

    await client.query('commit');
    console.log(`✓ Importación completada: ${okCount} número(s) de parte insertados/actualizados.`);
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error al importar:', err);
  process.exit(1);
});