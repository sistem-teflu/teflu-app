import { ToneBadge, type Tone } from '@/components/common/tone-badge';
import { STATUS_LABELS, type OrderStatus } from '../model/types';

/** Color de la etiqueta según el estatus. */
const STATUS_TONE: Record<OrderStatus, Tone> = {
  abierta: 'amber',
  en_proceso: 'blue',
  terminada: 'violet',
  cerrada: 'green',
  cancelada: 'gray',
};

/** Etiqueta de color con el estatus de la orden. */
export function StatusBadge({ status }: { status: OrderStatus }) {
  return <ToneBadge tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</ToneBadge>;
}
