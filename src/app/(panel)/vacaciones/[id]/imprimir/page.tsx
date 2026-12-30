import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { formatDateTime } from '@/lib/datetime';
import { getServiceYears } from '@/modules/vacations/lib/calculator';
import { getVacationRequestById } from '@/modules/vacations/model/repository';

export const metadata: Metadata = { title: 'Formato de vacaciones' };

const TABULADOR = [
  ['1', '12'],
  ['2', '14'],
  ['3', '16'],
  ['4', '18'],
  ['5', '20'],
  ['6-10', '22'],
  ['11-15', '24'],
  ['16-20', '26'],
  ['21-25', '28'],
  ['26-30', '30'],
  ['31-35', '32'],
] as const;

export default async function PrintVacationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const me = await requireUser();
  const { id } = await params;
  const req = await getVacationRequestById(id);
  if (!req) notFound();

  const canView = req.userId === me.id || can(me.role, 'vacations:read', me.permissions);
  if (!canView) notFound();

  const yearsOfService = req.hireDate ? getServiceYears(req.hireDate) : 0;

  return (
    <div className="mx-auto max-w-[820px] bg-white p-6 text-black print:p-0">
      {/* Encabezado */}
      <div className="mb-4 flex items-center justify-between rounded-xl border-2 border-black px-6 py-4">
        <div className="text-center">
          <div className="text-2xl font-black tracking-tight">
            <span className="bg-slate-700 px-3 py-1 text-white">GRUPO</span>
            <span className="bg-red-600 px-3 py-1 text-white">ABX</span>
          </div>
          <p className="mt-1 text-sm font-bold tracking-wide">FORMATO DE VACACIONES</p>
        </div>
        <div className="text-right text-sm">
          <div className="font-semibold">
            Folio: <span className="border-b border-black px-2 font-mono">{req.folio}</span>
          </div>
          {req.isAdvance && (
            <div className="mt-1 inline-block rounded border border-black px-2 py-0.5 text-xs font-bold uppercase">
              Adelanto de periodo
            </div>
          )}
        </div>
      </div>

      {/* Datos del empleado */}
      <div className="mb-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
        <div className="col-span-2 flex gap-2">
          <span className="font-semibold whitespace-nowrap">Nombre empleado:</span>
          <span className="flex-1 border-b border-black text-center font-medium uppercase">
            {req.employeeName}
          </span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">No. de empleado:</span>
          <span className="flex-1 border-b border-black text-center">{req.employeeNumber ?? '-'}</span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">Sucursal:</span>
          <span className="flex-1 border-b border-black text-center uppercase">{req.branch ?? '-'}</span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">División:</span>
          <span className="flex-1 border-b border-black text-center uppercase">{req.division ?? '-'}</span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">Puesto:</span>
          <span className="flex-1 border-b border-black text-center uppercase">{req.position ?? '-'}</span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">Fecha de ingreso:</span>
          <span className="flex-1 border-b border-black text-center">{req.hireDate ?? '-'}</span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">Fecha de solicitud:</span>
          <span className="flex-1 border-b border-black text-center">
            {formatDateTime(req.createdAt.toISOString())}
          </span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">Años de servicio:</span>
          <span className="flex-1 border-b border-black text-center">{yearsOfService}</span>
        </div>
        <div className="flex gap-2">
          <span className="font-semibold whitespace-nowrap">Solicito vacaciones del año:</span>
          <span className="flex-1 border-b border-black text-center font-semibold">
            {req.serviceYear}
          </span>
        </div>
      </div>

      {/* Tabla de conceptos + tabulador */}
      <div className="mb-4 grid grid-cols-[1.2fr_1fr] gap-4">
        <table className="w-full border-collapse border border-black text-xs">
          <thead>
            <tr className="bg-slate-300">
              <th colSpan={2} className="border border-black px-2 py-1 text-center font-bold">
                CONCEPTOS APLICABLES
              </th>
              <th className="w-16 border border-black px-2 py-1 text-center font-bold">Días</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="w-12 border border-black px-1 text-center" />
              <td className="border border-black bg-slate-200 px-2 py-1.5">
                a) # días que le corresponden en el periodo
              </td>
              <td className="border border-black text-center text-base font-bold">{req.entitledDays}</td>
            </tr>
            <tr>
              <td className="border border-black px-1 text-center">Menos</td>
              <td className="border border-black bg-slate-200 px-2 py-1.5">
                b) Días disfrutados en el periodo
              </td>
              <td className="border border-black text-center text-base font-bold">{req.takenDaysBefore}</td>
            </tr>
            <tr>
              <td className="border border-black px-1 text-center">Igual</td>
              <td className="border border-black bg-slate-200 px-2 py-1.5">
                c) Saldo de vacaciones (c = a - b)
              </td>
              <td className="border border-black text-center text-base font-bold">{req.balanceBefore}</td>
            </tr>
            <tr>
              <td className="border border-black px-1 text-center">Menos</td>
              <td className="border border-black bg-slate-200 px-2 py-1.5">
                d) # días autorizados a disfrutar en esta solicitud
              </td>
              <td className="border border-black text-center text-base font-bold">{req.requestedDays}</td>
            </tr>
            <tr>
              <td className="border border-black px-1 text-center">Igual</td>
              <td className="border border-black bg-slate-200 px-2 py-1.5">
                e) Días pendientes por disfrutar (saldo e = c - d)
              </td>
              <td className="border border-black text-center text-base font-bold">{req.remainingDays}</td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse border border-black text-xs">
          <thead>
            <tr className="bg-slate-300">
              <th colSpan={2} className="border border-black px-2 py-1 text-center font-bold">
                TABULADOR DE VACACIONES
              </th>
            </tr>
            <tr className="bg-sky-200">
              <th className="border border-black px-2 py-0.5 text-center">Años laborados</th>
              <th className="border border-black px-2 py-0.5 text-center">Días (nueva reforma)</th>
            </tr>
          </thead>
          <tbody>
            {TABULADOR.map(([years, days]) => (
              <tr key={years}>
                <td className="border border-black px-2 py-0.5 text-center">{years}</td>
                <td className="border border-black px-2 py-0.5 text-center">{days}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Fechas */}
      <table className="mb-4 w-full border-collapse border border-black text-center text-xs">
        <thead className="bg-slate-300 font-bold">
          <tr>
            <th className="w-[34%] border border-black px-2 py-1" rowSpan={2}>
              Fecha en que se disfrutarán las vacaciones
            </th>
            <th className="border border-black px-2 py-1">DESDE:</th>
            <th className="border border-black px-2 py-1">HASTA:</th>
            <th className="border border-black px-2 py-1">REGRESA EL DÍA:</th>
          </tr>
          <tr className="bg-white text-sm font-medium">
            <td className="border border-black px-2 py-2">{req.startDate}</td>
            <td className="border border-black px-2 py-2">{req.endDate}</td>
            <td className="border border-black px-2 py-2">{req.returnDate}</td>
          </tr>
        </thead>
      </table>

      {/* Comentarios */}
      <div className="mb-10 border border-black">
        <div className="border-b border-black bg-slate-200 py-1 text-center text-xs font-bold">
          COMENTARIOS
        </div>
        <div className="min-h-[68px] p-3 text-sm whitespace-pre-wrap">{req.comments ?? ''}</div>
      </div>

      {/* 4 Firmas */}
      <div className="grid grid-cols-2 gap-x-12 gap-y-12 text-center text-xs">
        <div>
          <div className="mb-1 min-h-[28px] text-[11px] text-slate-600">
            {req.bossName ? `${req.bossName} · ${formatDateTime(req.bossSignedAt?.toISOString() ?? null)}` : ''}
          </div>
          <div className="border-t border-black pt-1 font-semibold">JEFE DE DEPARTAMENTO</div>
        </div>
        <div>
          <div className="mb-1 min-h-[28px] text-[11px] text-slate-600">
            {req.managerName ? `${req.managerName} · ${formatDateTime(req.managerSignedAt?.toISOString() ?? null)}` : ''}
          </div>
          <div className="border-t border-black pt-1 font-semibold">GERENTE DE AREA</div>
        </div>
        <div>
          <div className="mb-1 min-h-[28px] text-[11px] text-slate-600">
            {req.hrName ? `${req.hrName} · ${formatDateTime(req.hrSignedAt?.toISOString() ?? null)}` : ''}
          </div>
          <div className="border-t border-black pt-1 font-semibold">GERENCIA DE RECURSOS HUMANOS</div>
        </div>
        <div>
          <div className="mb-1 min-h-[28px] text-[11px] text-slate-600">
            {req.employeeName} · {formatDateTime(req.employeeSignedAt.toISOString())}
          </div>
          <div className="border-t border-black pt-1 font-semibold">FIRMA DEL TRABAJADOR</div>
        </div>
      </div>
    </div>
  );
}