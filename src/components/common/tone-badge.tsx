import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

/** Colores semánticos para etiquetas (estatus, alertas). Se aplican sobre el Badge oficial de shadcn. */
const TONES = {
  amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-blue-100 text-blue-800',
  violet: 'bg-violet-100 text-violet-800',
  green: 'bg-emerald-100 text-emerald-800',
  gray: 'bg-slate-200 text-slate-700',
  red: 'bg-red-100 text-red-800',
} as const;

export type Tone = keyof typeof TONES;

/** Etiqueta de color. Ej.: <ToneBadge tone="green">Cerrada</ToneBadge> */
export function ToneBadge({
  tone,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Badge>, 'variant'> & { tone: Tone }) {
  return <Badge variant="outline" className={cn('border-transparent', TONES[tone], className)} {...props} />;
}
