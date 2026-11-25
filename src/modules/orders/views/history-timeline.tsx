import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/datetime';
import { AUDIT_ACTION_LABELS, FIELD_LABELS, formatChangeValue } from '../model/labels';
import type { HistoryEntry } from '../model/types';

/**
 * Línea de tiempo del historial de cambios de una orden (viene de la bitácora de auditoría).
 * Muestra quién, cuándo, qué acción y el antes → después de cada campo modificado.
 */
export function HistoryTimeline({ entries }: { entries: HistoryEntry[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de cambios</CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin movimientos.</p>
        ) : (
          <ol className="relative space-y-5 border-l pl-5">
            {entries.map((entry) => {
              const changed = Object.entries(entry.changes);
              const reason = typeof entry.meta.reason === 'string' ? entry.meta.reason : null;
              return (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                  <p className="text-sm font-semibold">{AUDIT_ACTION_LABELS[entry.action] ?? entry.action}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.actorName} · {formatDateTime(entry.createdAt)}
                  </p>
                  {reason && <p className="mt-1 text-sm">Motivo: {reason}</p>}
                  {entry.action === 'print' && typeof entry.meta.copies === 'string' && (
                    <p className="mt-1 text-sm text-muted-foreground">Copias: {entry.meta.copies}</p>
                  )}
                  {changed.length > 0 && entry.action !== 'create' && (
                    <ul className="mt-2 space-y-1.5">
                      {changed.map(([field, { from, to }]) => (
                        <li key={field} className="rounded-md bg-muted/60 px-3 py-2 text-xs">
                          <span className="font-semibold">{FIELD_LABELS[field] ?? field}: </span>
                          <span className="text-muted-foreground line-through decoration-muted-foreground/50">
                            {formatChangeValue(field, from)}
                          </span>
                          <span aria-hidden> → </span>
                          <span className="sr-only"> cambió a </span>
                          <span className="font-medium">{formatChangeValue(field, to)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
