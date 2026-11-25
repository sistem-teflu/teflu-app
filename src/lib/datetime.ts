// Utilidades de fecha/hora sin dependencias externas (solo Intl del navegador/Node).
// Todo se captura y muestra en la zona horaria de la planta (APP_TIMEZONE).

/** Zona horaria de la planta. Se configura con NEXT_PUBLIC_APP_TIMEZONE. */
export const APP_TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE ?? 'America/Mexico_City';

/**
 * Formatea una fecha/hora para mostrarla al usuario, ej. "29/10/2026 11:05".
 * Devuelve "—" si el valor está vacío.
 */
export function formatDateTime(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '—';
  return `${formatDate(value, tz)} ${formatTime(value, tz)}`;
}

/** Solo la fecha, ej. "29/10/2026". */
export function formatDate(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: tz,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

/** Solo la hora (24 h), ej. "11:05". */
export function formatTime(value: Date | string | null | undefined, tz = APP_TIMEZONE): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

/**
 * Diferencia entre la hora local de una zona y UTC (en milisegundos) en un instante dado.
 * Es el truco estándar con Intl para convertir entre hora local y UTC sin librerías externas.
 */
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

/**
 * Convierte el texto de un <input type="datetime-local"> ("2026-10-29T11:05"),
 * interpretado en la zona horaria de la planta, al instante UTC correspondiente.
 */
export function zonedLocalToDate(local: string, tz = APP_TIMEZONE): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!match) throw new Error(`Fecha/hora inválida: ${local}`);
  const [y, mo, d, h, mi] = match.slice(1).map(Number) as [number, number, number, number, number];
  const naiveUtc = Date.UTC(y, mo - 1, d, h, mi);
  // Dos pasadas para resolver correctamente cambios de horario (DST).
  const first = naiveUtc - zoneOffsetMs(new Date(naiveUtc), tz);
  return new Date(naiveUtc - zoneOffsetMs(new Date(first), tz));
}

/**
 * Inverso de `zonedLocalToDate`: convierte un instante al texto que espera
 * <input type="datetime-local"> ("2026-10-29T11:05") en la zona de la planta.
 */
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
