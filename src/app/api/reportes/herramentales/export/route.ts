import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/dal';
import { db } from '@/lib/db';
import {
  COMPONENT_LABELS,
  getThicknessStatus,
  type ComponentCode,
} from '@/modules/production/model/components';

export const dynamic = 'force-dynamic';

interface ExportRow {
  captureId: number;
  createdAt: Date;
  turno: string;
  adjusterName: string;
  machineCode: string;
  partNumber: string;
  toolingCode: string | null;
  pieces: number;
  component: ComponentCode;
  hadChange: boolean;
  thicknessMm: number | null;
  comments: string | null;
}

function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  await requirePermission(['reports:read']);

  const rows = await db.query<ExportRow>(
    `select c.id as "captureId",
            c.created_at as "createdAt",
            c.turno,
            c.adjuster_name as "adjusterName",
            c.machine_code as "machineCode",
            c.part_number as "partNumber",
            t.code as "toolingCode",
            c.pieces,
            i.component,
            i.had_change as "hadChange",
            i.thickness_mm::float8 as "thicknessMm",
            i.comments
       from component_capture_items i
       join component_captures c on c.id = i.capture_id
       left join lateral (
         select tm.code
           from tooling_part_numbers tp
           join toolings tm on tm.id = tp.tooling_id
          where tp.part_number = c.part_number
            and split_part(upper(tm.code), '-', 1) = replace(upper(c.machine_code), '-', '')
          limit 1
       ) t on true
      order by c.created_at desc, c.id desc, i.component asc`,
  );

  const headers = [
    'ID Captura',
    'Fecha',
    'Turno',
    'Ajustador',
    'Máquina',
    'No. Parte',
    'Herramental',
    'Piezas',
    'Componente',
    'Hubo cambio',
    'Espesor (mm)',
    'Estado espesor',
    'Comentarios',
  ];

  const lines = [headers.map(escapeCsv).join(',')];

  for (const r of rows) {
    const status = getThicknessStatus(r.thicknessMm);
    const statusLabel =
      status === 'critical'
        ? 'Límite'
        : status === 'warning'
          ? 'Próximo a cambio'
          : status === 'ok'
            ? 'OK'
            : '';

    const fecha = new Date(r.createdAt).toLocaleString('es-MX', {
      timeZone: 'America/Monterrey',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    lines.push(
      [
        r.captureId,
        fecha,
        r.turno,
        r.adjusterName,
        r.machineCode,
        r.partNumber,
        r.toolingCode ?? 'Sin asignar',
        r.pieces,
        COMPONENT_LABELS[r.component] ?? r.component,
        r.hadChange ? 'Sí' : 'No',
        r.thicknessMm !== null ? r.thicknessMm.toFixed(2) : '',
        statusLabel,
        r.comments ?? '',
      ]
        .map(escapeCsv)
        .join(','),
    );
  }

  // BOM UTF-8 (\uFEFF) para que Excel detecte acentos y columnas correctamente
  const csv = '\uFEFF' + lines.join('\r\n');
  const today = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="herramentales-componentes-${today}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}