import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requirePermission } from '@/lib/auth/dal';
import {
  COMPONENT_LABELS,
  THICKNESS_LIMIT_MM,
  getThicknessStatus,
} from '@/modules/production/model/components';
import { getToolingLifeReport } from '@/modules/reports/model/tooling-report';
import { AlertTriangle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Reporte de herramentales' };

export default async function ToolingReportPage() {
  await requirePermission(['reports:read']);
  const rows = await getToolingLifeReport();

  const grouped = new Map<number, { code: string; name: string; items: typeof rows }>();
  for (const r of rows) {
    const entry = grouped.get(r.toolingId) ?? { code: r.toolingCode, name: r.toolingName, items: [] };
    entry.items.push(r);
    grouped.set(r.toolingId, entry);
  }

  return (
    <>
      <PageHeader
        title="Vida útil por herramental"
        description={`Piezas acumuladas desde el último cambio y alertas de espesor (límite ${THICKNESS_LIMIT_MM} mm).`}
      />
      <div className="mb-4 flex justify-end">
        <Button asChild variant="outline" size="sm">
          <a href="/api/reportes/herramentales/export" download>
            <Download className="h-4 w-4" /> Exportar a Excel
          </a>
        </Button>
      </div>
      {grouped.size === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Aún no hay capturas vinculadas a un herramental. Asegúrate de asignar los números de parte en Administración → Herramentales.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Array.from(grouped.entries()).map(([id, group]) => (
            <Card key={id}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {group.code === group.name ? group.code : `${group.code} — ${group.name}`}
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Componente</th>
                      <th className="py-2 pr-4 text-right font-medium">Pzas desde cambio</th>
                      <th className="py-2 pr-4 text-right font-medium">Pzas totales</th>
                      <th className="py-2 pr-4 text-right font-medium">Cambios</th>
                      <th className="py-2 pr-4 text-right font-medium">Promedio / cambio</th>
                      <th className="py-2 font-medium">Último espesor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {group.items.map((item) => {
                      const status = getThicknessStatus(item.latestThicknessMm);
                      return (
                        <tr key={item.component}>
                          <td className="py-2.5 pr-4 font-medium">
                            {COMPONENT_LABELS[item.component]}
                          </td>
                          <td className="py-2.5 pr-4 text-right tabular-nums">
                            {item.piecesSinceChange.toLocaleString('es-MX')}
                          </td>
                          <td className="py-2.5 pr-4 text-right tabular-nums text-muted-foreground">
                            {item.totalPieces.toLocaleString('es-MX')}
                          </td>
                          <td className="py-2.5 pr-4 text-right tabular-nums">{item.changesCount}</td>
                          <td className="py-2.5 pr-4 text-right tabular-nums">
                            {item.avgPiecesPerChange !== null
                              ? item.avgPiecesPerChange.toLocaleString('es-MX')
                              : '—'}
                          </td>
                          <td className="py-2.5">
                            {item.latestThicknessMm === null ? (
                              <span className="text-muted-foreground">—</span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
                                  status === 'critical'
                                    ? 'bg-red-100 text-red-800'
                                    : status === 'warning'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-green-100 text-green-800'
                                }`}
                              >
                                {status !== 'ok' && <AlertTriangle className="h-3 w-3" />}
                                {item.latestThicknessMm.toFixed(2)} mm
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}