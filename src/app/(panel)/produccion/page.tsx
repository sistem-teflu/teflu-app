import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { requirePermission } from '@/lib/auth/dal';
import { detectShiftCode, detectShiftKind } from '@/lib/datetime';
import { listCatalog,listMachinesByProcess } from '@/modules/orders/model/repository';
import { listActivePartNumberOptions } from '@/modules/part-numbers/model/repository';
import { CaptureForm } from '@/modules/production/views/capture-form';

export const metadata: Metadata = { title: 'Piezas por componente' };

const FALLBACK_LABELS = { dia: 'Día', tarde: 'Tarde', noche: 'Noche' } as const;

export default async function ProductionPage() {
  const user = await requirePermission(['production:read', 'production:create']);

  const [machines, turnos, partNumbers] = await Promise.all([
    listMachinesByProcess('doblado'),
    listCatalog('turno'),
    listActivePartNumberOptions(),
  ]);

  const shiftCode = detectShiftCode(turnos);
  const matched = shiftCode ? turnos.find((t) => t.code === shiftCode) : undefined;
  const kind = detectShiftKind();
  const detectedTurno = matched?.label ?? (kind ? FALLBACK_LABELS[kind] : 'Sin turno');

  return (
    <>
      <PageHeader
        title="Piezas por componente"
        description="Registra la producción del turno, cambios de componentes y espesor de la placa de bronce."
      />
      <CaptureForm
        machines={machines}
        partNumbers={partNumbers}
        adjusterName={user.name}
        detectedTurno={detectedTurno}
      />
    </>
  );
}