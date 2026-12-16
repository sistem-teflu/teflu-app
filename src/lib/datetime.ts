// Utilidades de fecha/hora sin dependencias externas (solo Intl del navegador/Node).
// Todo se captura y muestra en la zona horaria de la planta (APP_TIMEZONE).

/** Zona horaria de la planta. Se configura con NEXT_PUBLIC_APP_TIMEZONE. */
export const APP_TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE ?? 'America/Mexico_City';

export function formatDateTime(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '—';
  return `${formatDate(value, tz)} ${formatTime(value, tz)}`;
}

export function formatDate(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: tz,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatTime(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

function zoneOffsetMs(date: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

export function zonedLocalToDate(local: string, tz = APP_TIMEZONE): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match) throw new Error(`Fecha/hora inválida: ${local}`);
  const [y, mo, d, h, mi] = match.slice(1).map(Number) as [number, number, number, number, number];
  const naiveUtc = Date.UTC(y, mo - 1, d, h, mi);
  const first = naiveUtc - zoneOffsetMs(new Date(naiveUtc), tz);
  return new Date(naiveUtc - zoneOffsetMs(new Date(first), tz));
}

export function toLocalInput(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

export type ShiftKind = 'dia' | 'tarde' | 'noche';

/**
 * Determina el turno activo según el día y hora local de la planta:
 *  - Lunes a viernes: Día (06:00-14:00), Tarde (14:00-22:30), Noche (22:30-06:00)
 *  - Sábado: Noche (00:00-06:00, continuación del viernes), Día (06:00-12:00)
 *  - Domingo: Noche (22:30-24:00)
 */
export function detectShiftKind(date = new Date(), tz = APP_TIMEZONE): ShiftKind | undefined {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);

  const weekday = parts.find((p) => p.type === 'weekday')?.value;
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  const mins = hour * 60 + minute;

  const isMonToFri = weekday === 'Mon' || weekday === 'Tue' || weekday === 'Wed' || weekday === 'Thu' || weekday === 'Fri';

  if (isMonToFri) {
    if (mins >= 6 * 60 && mins < 14 * 60) return 'dia';
    if (mins >= 14 * 60 && mins < 22 * 60 + 30) return 'tarde';
    return 'noche';
  }

  if (weekday === 'Sat') {
    if (mins < 6 * 60) return 'noche';
    if (mins < 12 * 60) return 'dia';
    return undefined;
  }

  if (weekday === 'Sun') {
    if (mins >= 22 * 60 + 30) return 'noche';
    return undefined;
  }

  return undefined;
}

const SHIFT_DEFAULTS: Record<ShiftKind, { code: string; keywords: string[] }> = {
  dia: { code: '1', keywords: ['dia', 'día'] },
  tarde: { code: '2', keywords: ['tarde'] },
  noche: { code: '3', keywords: ['noche'] },
};

/** Resuelve el `code` del catálogo de turnos correspondiente al horario actual. */
export function detectShiftCode(
  turnos: Array<{ code: string; label: string }>,
  date = new Date(),
  tz = APP_TIMEZONE,
): string | undefined {
  const kind = detectShiftKind(date, tz);
  if (!kind) return undefined;
  const target = SHIFT_DEFAULTS[kind];
  const byCode = turnos.find((t) => t.code === target.code);
  if (byCode) return byCode.code;
  const byLabel = turnos.find((t) => target.keywords.some((k) => t.label.toLowerCase().includes(k)));
  return byLabel?.code;
}