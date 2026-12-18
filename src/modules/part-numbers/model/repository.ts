import 'server-only';
import { AppError } from '@/lib/action';
import { db } from '@/lib/db';
import { isUniqueViolation } from '@/modules/admin/model/users';
import type { MachineType, PartNumberRow } from './types';

const COLUMNS = `
  id,
  customer,
  machine_code as "machineCode",
  part_number as "partNumber",
  machine_type as "machineType",
  cycle_time::float8 as "cycleTime",
  rate_per_hour::float8 as "ratePerHour",
  active
`;

export async function listPartNumbers(options: { onlyActive?: boolean } = {}): Promise<PartNumberRow[]> {
  return db.query<PartNumberRow>(
    `select ${COLUMNS}
       from part_numbers
      ${options.onlyActive ? 'where active = true' : ''}
      order by active desc, part_number asc, machine_type asc, machine_code asc`,
  );
}

/** Lista única de números de parte activos para los dropdowns. */
export async function listActivePartNumberOptions(): Promise<Array<{ partNumber: string; customer: string | null }>> {
  return db.query<{ partNumber: string; customer: string | null }>(
    `select distinct on (part_number) part_number as "partNumber", customer
       from part_numbers
      where active = true
      order by part_number asc, machine_type asc`,
  );
}

export async function createPartNumber(input: {
  customer: string;
  machineCode: string;
  partNumber: string;
  machineType: MachineType;
  cycleTime: number;
  ratePerHour: number;
}): Promise<void> {
  try {
    await db.query(
      `insert into part_numbers (customer, machine_code, part_number, machine_type, cycle_time, rate_per_hour)
       values ($1, $2, $3, $4, $5, $6)`,
      [input.customer, input.machineCode, input.partNumber, input.machineType, input.cycleTime, input.ratePerHour],
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError('conflict', 'Ya existe ese número de parte registrado en esa máquina.', {
        partNumber: ['Combinación ya registrada.'],
      });
    }
    throw error;
  }
}

export async function updatePartNumber(input: {
  id: number;
  customer: string;
  machineCode: string;
  partNumber: string;
  machineType: MachineType;
  cycleTime: number;
  ratePerHour: number;
  active: boolean;
}): Promise<void> {
  try {
    const rows = await db.query<{ id: number }>(
      `update part_numbers
          set customer = $2,
              machine_code = $3,
              part_number = $4,
              machine_type = $5,
              cycle_time = $6,
              rate_per_hour = $7,
              active = $8,
              updated_at = now()
        where id = $1
        returning id`,
      [
        input.id,
        input.customer,
        input.machineCode,
        input.partNumber,
        input.machineType,
        input.cycleTime,
        input.ratePerHour,
        input.active,
      ],
    );
    if (rows.length === 0) throw new AppError('not_found', 'El número de parte no existe.');
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError('conflict', 'Ya existe ese número de parte registrado en esa máquina.');
    }
    throw error;
  }
}