import { formatDateTime } from '@/lib/datetime';
import type { OrderPart, OrderSignatures } from './types';

// =====================================================================
// MODELO — textos legibles para el historial de cambios.
// Si agregas una columna a work_orders y quieres que se audite, agrégala aquí
// (AUDITED_FIELDS se deriva de FIELD_LABELS).
// =====================================================================

/** Campo de la orden → etiqueta que ve el usuario en el historial. */
export const FIELD_LABELS: Record<string, string> = {
  status: 'Estatus',
  requesterName: 'Solicitante',
  machineCode: 'Código de máquina',
  proceso: 'Proceso',
  turno: 'Turno',
  stopCause: 'Causa paro',
  description: 'Descripción',
  responsibleName: 'Responsable de ajuste',
  startedAt: 'Hora de inicio',
  finishedAt: 'Hora de término',
  activities: 'Actividades',
  parts: 'Refacciones utilizadas',
  signatures: 'Firmas',
  cancelReason: 'Motivo de cancelación',
};

/** Campos que se comparan para generar el historial. */
export const AUDITED_FIELDS = Object.keys(FIELD_LABELS);

/** Acción registrada en la bitácora → texto legible. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  create: 'Creó la orden',
  update: 'Modificó la orden',
  assign: 'Asignó responsable',
  start: 'Inició el ajuste',
  finish: 'Terminó y firmó (personal de ajuste)',
  approve: 'Firmó y cerró (jefe inmediato)',
  reopen: 'Reabrió la orden',
  cancel: 'Canceló la orden',
  print: 'Imprimió la hoja',
  login: 'Inició sesión',
  logout: 'Cerró sesión',
  login_failed: 'Intento de acceso fallido',
  password_change: 'Cambió su contraseña',
  password_reset: 'Restableció la contraseña de un usuario',
  user_create: 'Creó un usuario',
  user_update: 'Modificó un usuario',
  catalog_create: 'Agregó un elemento de catálogo',
  catalog_update: 'Modificó un elemento de catálogo',
};

/** Texto legible para un valor del historial (fechas, booleanos, refacciones, firmas…). */
export function formatChangeValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'stopCause') return value ? 'Sí' : 'No';
  if (field === 'startedAt' || field === 'finishedAt') return formatDateTime(String(value));
  if (field === 'parts' && Array.isArray(value)) {
    const parts = value as OrderPart[];
    return parts.length === 0 ? '—' : parts.map((p) => `${p.qty} × ${p.description}`).join('; ');
  }
  if (field === 'signatures' && typeof value === 'object') {
    const s = value as OrderSignatures;
    const names = [s.tech && `Ajuste: ${s.tech.name}`, s.boss && `Jefe: ${s.boss.name}`].filter(Boolean);
    return names.length ? names.join('; ') : '—';
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}
