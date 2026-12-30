/**
 * Tabulador de vacaciones (nueva reforma LFT).
 * Año 1: 12, 2: 14, 3: 16, 4: 18, 5: 20, 6-10: 22, 11-15: 24, etc.
 */
export function getEntitledDays(serviceYear: number): number {
  if (serviceYear <= 0) return 0;
  if (serviceYear <= 5) return 10 + serviceYear * 2;
  return 22 + Math.floor((serviceYear - 6) / 5) * 2;
}

/** Parsea 'YYYY-MM-DD' en fecha UTC para evitar desfases por zona horaria. */
function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Años cumplidos de servicio a la fecha indicada (por defecto hoy). */
export function getServiceYears(hireDate: string | Date, asOf: Date = new Date()): number {
  const start = typeof hireDate === 'string' ? parseIsoDate(hireDate) : hireDate;
  let years = asOf.getUTCFullYear() - start.getUTCFullYear();
  const monthDiff = asOf.getUTCMonth() - start.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && asOf.getUTCDate() < start.getUTCDate())) {
    years -= 1;
  }
  return Math.max(0, years);
}

export interface ExcludedDay {
  date: string;
  reason: 'descanso' | 'festivo';
}

export interface VacationRangeResult {
  requestedDays: number;
  excludedDays: ExcludedDay[];
  suggestedReturnDate: string;
}

/**
 * Calcula los días efectivos de vacaciones entre startDate y endDate,
 * excluyendo los días de descanso del empleado (0=Dom..6=Sáb) y los festivos.
 */
export function calculateVacationRange(
  startDate: string,
  endDate: string,
  restDays: readonly number[] = [0],
  holidays: Iterable<string> = [],
): VacationRangeResult {
  const holidaySet = new Set(Array.from(holidays, (h) => h.slice(0, 10)));
  const restSet = new Set(restDays);

  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return { requestedDays: 0, excludedDays: [], suggestedReturnDate: endDate };
  }

  let requestedDays = 0;
  const excludedDays: ExcludedDay[] = [];

  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const iso = formatIsoDate(cursor);
    const weekday = cursor.getUTCDay();

    if (holidaySet.has(iso)) {
      excludedDays.push({ date: iso, reason: 'festivo' });
    } else if (restSet.has(weekday)) {
      excludedDays.push({ date: iso, reason: 'descanso' });
    } else {
      requestedDays += 1;
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  // Siguiente día laborable después de endDate
  const returnCursor = new Date(end.getTime());
  returnCursor.setUTCDate(returnCursor.getUTCDate() + 1);
  for (let i = 0; i < 14; i++) {
    const iso = formatIsoDate(returnCursor);
    if (!holidaySet.has(iso) && !restSet.has(returnCursor.getUTCDay())) {
      break;
    }
    returnCursor.setUTCDate(returnCursor.getUTCDate() + 1);
  }

  return {
    requestedDays,
    excludedDays,
    suggestedReturnDate: formatIsoDate(returnCursor),
  };
}

export interface VacationBalanceSummary {
  entitledDays: number;     // a) Correspondientes
  takenDaysBefore: number;  // b) Disfrutados previos aprobados
  balanceBefore: number;    // c) Saldo disponible (a - b)
  requestedDays: number;    // d) Días de esta solicitud
  remainingDays: number;    // e) Pendientes por disfrutar (c - d)
  isAdvance: boolean;       // true si el periodo > años cumplidos
}

export function calculateVacationBalance(params: {
  serviceYear: number;
  currentServiceYears: number;
  takenDaysBefore: number;
  requestedDays: number;
}): VacationBalanceSummary {
  const entitledDays = getEntitledDays(params.serviceYear);
  const balanceBefore = entitledDays - params.takenDaysBefore;
  const remainingDays = balanceBefore - params.requestedDays;

  return {
    entitledDays,
    takenDaysBefore: params.takenDaysBefore,
    balanceBefore,
    requestedDays: params.requestedDays,
    remainingDays,
    isAdvance: params.serviceYear > params.currentServiceYears,
  };
}

export const VACATION_STATUS_LABELS: Record<string, string> = {
  pendiente_jefe: 'Pendiente Jefe de Depto.',
  pendiente_gerente: 'Pendiente Gerente de Área',
  pendiente_rh: 'Pendiente RH',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};