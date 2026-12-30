import 'server-only';
import { AppError } from '@/lib/action';
import { db } from '@/lib/db';
import {
  calculateVacationBalance,
  calculateVacationRange,
  getServiceYears,
} from '../lib/calculator';

export type VacationStatus =
  | 'pendiente_jefe'
  | 'pendiente_gerente'
  | 'pendiente_rh'
  | 'aprobada'
  | 'rechazada';

export interface EmployeeVacationProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  employeeNumber: string | null;
  branch: string | null;
  division: string | null;
  position: string | null;
  hireDate: string | null; // YYYY-MM-DD
  restDays: number[];
}

export interface HolidayRow {
  holidayDate: string; // YYYY-MM-DD
  name: string;
}

export interface VacationRequestRow {
  id: string;
  folio: string;
  userId: string;
  employeeName: string;
  employeeNumber: string | null;
  branch: string | null;
  division: string | null;
  position: string | null;
  hireDate: string | null;
  avatarUrl: string | null;

  serviceYear: number;
  isAdvance: boolean;

  entitledDays: number;
  takenDaysBefore: number;
  balanceBefore: number;
  requestedDays: number;
  remainingDays: number;

  startDate: string;
  endDate: string;
  returnDate: string;
  comments: string | null;

  status: VacationStatus;
  rejectionReason: string | null;

  employeeSignedAt: Date;
  bossName: string | null;
  bossSignedAt: Date | null;
  managerName: string | null;
  managerSignedAt: Date | null;
  hrName: string | null;
  hrSignedAt: Date | null;

  updatedByName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function getEmployeeVacationProfile(userId: string): Promise<EmployeeVacationProfile | null> {
  const [row] = await db.query<EmployeeVacationProfile>(
    `select id,
            name,
            email,
            avatar_url as "avatarUrl",
            employee_number as "employeeNumber",
            branch,
            division,
            position,
            to_char(hire_date, 'YYYY-MM-DD') as "hireDate",
            rest_days as "restDays"
       from users
      where id = $1`,
    [userId],
  );
  return row ?? null;
}

export async function listHolidays(): Promise<HolidayRow[]> {
  return db.query<HolidayRow>(
    `select to_char(holiday_date, 'YYYY-MM-DD') as "holidayDate", name
       from holidays
      order by holiday_date asc`,
  );
}

export async function upsertHoliday(holidayDate: string, name: string): Promise<void> {
  await db.query(
    `insert into holidays (holiday_date, name)
     values ($1, $2)
     on conflict (holiday_date) do update set name = excluded.name`,
    [holidayDate, name.trim()],
  );
}

export async function deleteHoliday(holidayDate: string): Promise<void> {
  await db.query('delete from holidays where holiday_date = $1', [holidayDate]);
}

/** Suma los días disfrutados de solicitudes APROBADAS en un periodo específico. */
export async function getTakenDays(
  userId: string,
  serviceYear: number,
  excludeRequestId?: string,
): Promise<number> {
  const params: unknown[] = [userId, serviceYear];
  let filter = '';
  if (excludeRequestId) {
    params.push(excludeRequestId);
    filter = `and id <> $3`;
  }
  const [row] = await db.query<{ total: number }>(
    `select coalesce(sum(requested_days), 0)::int as total
       from vacation_requests
      where user_id = $1
        and service_year = $2
        and status = 'aprobada'
        ${filter}`,
    params,
  );
  return row?.total ?? 0;
}

const REQUEST_SELECT = `
  select vr.id,
         vr.folio,
         vr.user_id as "userId",
         u.name as "employeeName",
         u.employee_number as "employeeNumber",
         u.branch,
         u.division,
         u.position,
         to_char(u.hire_date, 'YYYY-MM-DD') as "hireDate",
         u.avatar_url as "avatarUrl",
         vr.service_year as "serviceYear",
         vr.is_advance as "isAdvance",
         vr.entitled_days as "entitledDays",
         vr.taken_days_before as "takenDaysBefore",
         vr.balance_before as "balanceBefore",
         vr.requested_days as "requestedDays",
         vr.remaining_days as "remainingDays",
         to_char(vr.start_date, 'YYYY-MM-DD') as "startDate",
         to_char(vr.end_date, 'YYYY-MM-DD') as "endDate",
         to_char(vr.return_date, 'YYYY-MM-DD') as "returnDate",
         vr.comments,
         vr.status,
         vr.rejection_reason as "rejectionReason",
         vr.employee_signed_at as "employeeSignedAt",
         boss.name as "bossName",
         vr.boss_signed_at as "bossSignedAt",
         mgr.name as "managerName",
         vr.manager_signed_at as "managerSignedAt",
         hr.name as "hrName",
         vr.hr_signed_at as "hrSignedAt",
         upd.name as "updatedByName",
         vr.created_at as "createdAt",
         vr.updated_at as "updatedAt"
    from vacation_requests vr
    join users u on u.id = vr.user_id
    left join users boss on boss.id = vr.boss_id
    left join users mgr on mgr.id = vr.manager_id
    left join users hr on hr.id = vr.hr_id
    left join users upd on upd.id = vr.updated_by
`;

export async function listVacationRequests(opts?: {
  userId?: string;
  status?: VacationStatus;
}): Promise<VacationRequestRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (opts?.userId) {
    params.push(opts.userId);
    conditions.push(`vr.user_id = $${params.length}`);
  }
  if (opts?.status) {
    params.push(opts.status);
    conditions.push(`vr.status = $${params.length}`);
  }

  const where = conditions.length > 0 ? `where ${conditions.join(' and ')}` : '';
  return db.query<VacationRequestRow>(
    `${REQUEST_SELECT} ${where} order by vr.created_at desc`,
    params,
  );
}

export async function getVacationRequestById(id: string): Promise<VacationRequestRow | null> {
  const [row] = await db.query<VacationRequestRow>(`${REQUEST_SELECT} where vr.id = $1`, [id]);
  return row ?? null;
}

export async function createVacationRequest(input: {
  userId: string;
  serviceYear: number;
  startDate: string;
  endDate: string;
  returnDate?: string;
  comments?: string;
}): Promise<{ id: string; folio: string }> {
  const profile = await getEmployeeVacationProfile(input.userId);
  if (!profile) throw new AppError('not_found', 'Usuario no encontrado.');
  if (!profile.hireDate) {
    throw new AppError(
      'invalid',
      'No tienes una fecha de ingreso registrada. Solicita a RH que actualice tus datos laborales.',
    );
  }

  const currentServiceYears = getServiceYears(profile.hireDate);
  const maxAllowedYear = Math.max(1, currentServiceYears + 1);
  if (input.serviceYear < 1 || input.serviceYear > maxAllowedYear) {
    throw new AppError(
      'invalid',
      `Solo puedes solicitar periodos entre 1 y ${maxAllowedYear} (máximo 1 año adelantado).`,
      { serviceYear: [`Selecciona un periodo entre 1 y ${maxAllowedYear}.`] },
    );
  }

  const holidays = (await listHolidays()).map((h) => h.holidayDate);
  const range = calculateVacationRange(input.startDate, input.endDate, profile.restDays, holidays);
  if (range.requestedDays < 1) {
    throw new AppError(
      'invalid',
      'El rango seleccionado no incluye días laborables (solo descansos o festivos).',
      { startDate: ['Elige al menos un día laborable.'] },
    );
  }

  const returnDate = input.returnDate && input.returnDate >= input.endDate
    ? input.returnDate
    : range.suggestedReturnDate;

  const takenBefore = await getTakenDays(input.userId, input.serviceYear);
  const summary = calculateVacationBalance({
    serviceYear: input.serviceYear,
    currentServiceYears,
    takenDaysBefore: takenBefore,
    requestedDays: range.requestedDays,
  });

  if (summary.remainingDays < 0) {
    throw new AppError(
      'invalid',
      `Saldo insuficiente. Disponibles: ${summary.balanceBefore} días; solicitados: ${summary.requestedDays}.`,
      { endDate: [`Excede tu saldo disponible (${summary.balanceBefore} días).`] },
    );
  }

  const year = new Date().getFullYear();
  return db.transaction(async (tx) => {
    const [counter] = await tx.query<{ lastNumber: number }>(
      `insert into vacation_folio_counters (year, last_number)
       values ($1, 1)
       on conflict (year) do update set last_number = vacation_folio_counters.last_number + 1
       returning last_number as "lastNumber"`,
      [year],
    );
    const folio = `VAC-${year}-${String(counter!.lastNumber).padStart(4, '0')}`;

    const [created] = await tx.query<{ id: string }>(
      `insert into vacation_requests (
         folio, user_id, service_year, is_advance,
         entitled_days, taken_days_before, balance_before, requested_days, remaining_days,
         start_date, end_date, return_date, comments, status
       )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pendiente_jefe')
       returning id`,
      [
        folio,
        input.userId,
        input.serviceYear,
        summary.isAdvance,
        summary.entitledDays,
        summary.takenDaysBefore,
        summary.balanceBefore,
        summary.requestedDays,
        summary.remainingDays,
        input.startDate,
        input.endDate,
        returnDate,
        input.comments?.trim() || null,
      ],
    );

    return { id: created!.id, folio };
  });
}

export async function updateVacationRequest(input: {
  id: string;
  actorId: string;
  serviceYear: number;
  startDate: string;
  endDate: string;
  returnDate: string;
  comments?: string;
  status?: VacationStatus;
}): Promise<void> {
  const existing = await getVacationRequestById(input.id);
  if (!existing) throw new AppError('not_found', 'La solicitud no existe.');

  const profile = await getEmployeeVacationProfile(existing.userId);
  if (!profile?.hireDate) {
    throw new AppError('invalid', 'El empleado no tiene fecha de ingreso registrada.');
  }

  const holidays = (await listHolidays()).map((h) => h.holidayDate);
  const range = calculateVacationRange(input.startDate, input.endDate, profile.restDays, holidays);
  if (range.requestedDays < 1) {
    throw new AppError('invalid', 'El rango seleccionado no contiene días laborables.');
  }

  const currentServiceYears = getServiceYears(profile.hireDate);
  const takenBefore = await getTakenDays(existing.userId, input.serviceYear, existing.id);
  const summary = calculateVacationBalance({
    serviceYear: input.serviceYear,
    currentServiceYears,
    takenDaysBefore: takenBefore,
    requestedDays: range.requestedDays,
  });

  await db.query(
    `update vacation_requests
        set service_year = $2,
            is_advance = $3,
            entitled_days = $4,
            taken_days_before = $5,
            balance_before = $6,
            requested_days = $7,
            remaining_days = $8,
            start_date = $9,
            end_date = $10,
            return_date = $11,
            comments = $12,
            status = coalesce($13, status),
            updated_by = $14,
            updated_at = now()
      where id = $1`,
    [
      input.id,
      input.serviceYear,
      summary.isAdvance,
      summary.entitledDays,
      summary.takenDaysBefore,
      summary.balanceBefore,
      summary.requestedDays,
      summary.remainingDays,
      input.startDate,
      input.endDate,
      input.returnDate >= input.endDate ? input.returnDate : range.suggestedReturnDate,
      input.comments?.trim() || null,
      input.status ?? null,
      input.actorId,
    ],
  );
}

export async function advanceVacationStep(input: {
  id: string;
  actorId: string;
  step: 'boss' | 'manager' | 'hr';
}): Promise<void> {
  const stepMap = {
    boss: {
      expectedStatus: 'pendiente_jefe',
      nextStatus: 'pendiente_gerente',
      idCol: 'boss_id',
      dateCol: 'boss_signed_at',
    },
    manager: {
      expectedStatus: 'pendiente_gerente',
      nextStatus: 'pendiente_rh',
      idCol: 'manager_id',
      dateCol: 'manager_signed_at',
    },
    hr: {
      expectedStatus: 'pendiente_rh',
      nextStatus: 'aprobada',
      idCol: 'hr_id',
      dateCol: 'hr_signed_at',
    },
  } as const;

  const cfg = stepMap[input.step];
  const rows = await db.query<{ id: string }>(
    `update vacation_requests
        set status = $2,
            ${cfg.idCol} = $3,
            ${cfg.dateCol} = now(),
            updated_by = $3,
            updated_at = now()
      where id = $1
        and status = $4
      returning id`,
    [input.id, cfg.nextStatus, input.actorId, cfg.expectedStatus],
  );

  if (rows.length === 0) {
    throw new AppError('conflict', 'La solicitud ya cambió de estado o no corresponde a este paso.');
  }
}

export async function rejectVacationRequest(input: {
  id: string;
  actorId: string;
  reason: string;
}): Promise<void> {
  const rows = await db.query<{ id: string }>(
    `update vacation_requests
        set status = 'rechazada',
            rejection_reason = $2,
            updated_by = $3,
            updated_at = now()
      where id = $1
        and status in ('pendiente_jefe', 'pendiente_gerente', 'pendiente_rh')
      returning id`,
    [input.id, input.reason.trim(), input.actorId],
  );
  if (rows.length === 0) {
    throw new AppError('conflict', 'Solo se pueden rechazar solicitudes pendientes.');
  }
}