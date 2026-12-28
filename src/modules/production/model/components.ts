export const COMPONENT_CODES = [
  'waiper',
  'mandril',
  'placa_bronce_guia',
  'placa_bronce_mordaza',
] as const;

export type ComponentCode = (typeof COMPONENT_CODES)[number];

export interface ComponentMeta {
  code: ComponentCode;
  label: string;
  group?: string;
  hasThickness: boolean;
}

export const COMPONENTS: readonly ComponentMeta[] = [
  { code: 'waiper', label: 'WAIPER', hasThickness: false },
  { code: 'mandril', label: 'MANDRIL', hasThickness: false },
  { code: 'placa_bronce_guia', label: 'GUÍA', group: 'PLACA DE BRONCE', hasThickness: true },
  { code: 'placa_bronce_mordaza', label: 'MORDAZA', group: 'PLACA DE BRONCE', hasThickness: true },
];

export const COMPONENT_LABELS: Record<ComponentCode, string> = {
  waiper: 'Waiper',
  mandril: 'Mandril',
  placa_bronce_guia: 'Placa de bronce — Guía',
  placa_bronce_mordaza: 'Placa de bronce — Mordaza',
};

/** Umbrales de espesor en mm. */
export const THICKNESS_LIMIT_MM = 13.5;
export const THICKNESS_WARNING_MM = 14.0;

export function getThicknessStatus(mm: number | null): 'ok' | 'warning' | 'critical' | null {
  if (mm === null || !Number.isFinite(mm)) return null;
  if (mm <= THICKNESS_LIMIT_MM) return 'critical';
  if (mm <= THICKNESS_WARNING_MM) return 'warning';
  return 'ok';
}