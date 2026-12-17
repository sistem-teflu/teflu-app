import { ToneBadge } from '@/components/common/tone-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatDateTime, formatTime } from '@/lib/datetime';
import type { WorkOrder } from '../model/types';
import { StatusBadge } from './status-badge';

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children || '—'}</dd>
    </div>
  );
}

export function OrderSheet({ order }: { order: WorkOrder }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Folio</p>
            <CardTitle className="text-2xl text-primary">№ {String(order.folio).padStart(4, '0')}</CardTitle>
          </div>
          <StatusBadge status={order.status} />
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="Solicitante">{order.requesterName}</Item>
            <Item label="Código de máquina">{order.machineCode}</Item>
            <Item label="Proceso">{order.proceso}</Item>
            <Item label="Número de parte">{order.partNumber}</Item>
            <Item label="Turno">{order.turno}</Item>
            <Item label="Fecha">{formatDate(order.requestedAt)}</Item>
            <Item label="Hora">{formatTime(order.requestedAt)}</Item>
            <Item label="Causa paro">
              <ToneBadge tone={order.stopCause ? 'red' : 'gray'}>{order.stopCause ? 'Sí' : 'No'}</ToneBadge>
            </Item>
          </dl>
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Descripción</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{order.description}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ajuste</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Item label="Responsable de ajuste">{order.responsibleName}</Item>
            <Item label="Hora de inicio">{formatDateTime(order.startedAt)}</Item>
            <Item label="Hora de término">{formatDateTime(order.finishedAt)}</Item>
            <Item label="Piezas de scrap">{String(order.scrapQty)}</Item>
            <Item label="Defecto de las piezas">{order.defectReason}</Item>
          </dl>
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Actividades</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{order.activities || '—'}</p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Refacciones utilizadas</p>
            {order.parts.length === 0 ? (
              <p className="mt-1 text-sm">—</p>
            ) : (
              <table className="mt-2 w-full max-w-lg text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="w-24 py-1 font-medium">Cantidad</th>
                    <th className="py-1 font-medium">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {order.parts.map((p, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-1.5">{p.qty}</td>
                      <td className="py-1.5">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {order.status === 'cancelada' && order.cancelReason && (
            <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              <strong>Motivo de cancelación:</strong> {order.cancelReason}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Firmas</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {([
            ['Personal de ajuste', order.signatures.tech],
            ['Jefe inmediato', order.signatures.boss],
          ] as const).map(([label, signature]) => (
            <div key={label} className="rounded-md border border-dashed p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
              {signature ? (
                <>
                  <p className="mt-1 text-sm font-semibold">{signature.name}</p>
                  <p className="text-xs text-muted-foreground">Firmado el {formatDateTime(signature.at)}</p>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Pendiente</p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}