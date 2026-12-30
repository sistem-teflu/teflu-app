'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Pencil, Printer, XCircle } from 'lucide-react';
import { ToneBadge } from '@/components/common/tone-badge';
import { ActionForm, Field } from '@/components/forms/action-form';
import { NativeSelect } from '@/components/forms/native-select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { initials } from '@/lib/strings';
import {
  approveVacationAction,
  editVacationAction,
  rejectVacationAction,
} from '../controller/actions';
import { VACATION_STATUS_LABELS } from '../lib/calculator';
import type { VacationRequestRow } from '../model/repository';

const STATUS_TONE: Record<string, 'green' | 'amber' | 'red' | 'gray'> = {
  aprobada: 'green',
  pendiente_jefe: 'amber',
  pendiente_gerente: 'amber',
  pendiente_rh: 'amber',
  rechazada: 'red',
};

export interface VacationsBoardProps {
  requests: VacationRequestRow[];
  permissions: {
    canEdit: boolean;
    canApproveBoss: boolean;
    canApproveManager: boolean;
    canApproveHr: boolean;
    canPrint: boolean;
  };
}

function getNextStep(
  status: VacationRequestRow['status'],
): { step: 'boss' | 'manager' | 'hr'; label: string } | null {
  if (status === 'pendiente_jefe') return { step: 'boss', label: 'Firmar Jefe' };
  if (status === 'pendiente_gerente') return { step: 'manager', label: 'Firmar Gerente' };
  if (status === 'pendiente_rh') return { step: 'hr', label: 'Firmar RH' };
  return null;
}

function canApproveStep(
  step: 'boss' | 'manager' | 'hr',
  perms: VacationsBoardProps['permissions'],
): boolean {
  if (step === 'boss') return perms.canApproveBoss;
  if (step === 'manager') return perms.canApproveManager;
  return perms.canApproveHr;
}

function EditRequestDialog({ request }: { request: VacationRequestRow }) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil /> Editar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar {request.folio}</DialogTitle>
          <DialogDescription>
            {request.employeeName}. Al guardar se recalcularán los días y saldos excluyendo descansos y festivos.
          </DialogDescription>
        </DialogHeader>
        <ActionForm action={editVacationAction} onSuccess={() => setOpen(false)}>
          <input type="hidden" name="id" value={request.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Periodo (Año de servicio)" name="serviceYear">
              <Input
                id="serviceYear"
                name="serviceYear"
                type="number"
                min={1}
                defaultValue={request.serviceYear}
                required
              />
            </Field>
            <Field label="Estado" name="status">
              <NativeSelect id="status" name="status" defaultValue={request.status}>
                {Object.entries(VACATION_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Desde" name="startDate">
              <Input id="startDate" name="startDate" type="date" defaultValue={request.startDate} required />
            </Field>
            <Field label="Hasta" name="endDate">
              <Input id="endDate" name="endDate" type="date" defaultValue={request.endDate} required />
            </Field>
            <Field label="Regresa el día" name="returnDate">
              <Input id="returnDate" name="returnDate" type="date" defaultValue={request.returnDate} required />
            </Field>
          </div>
          <Field label="Comentarios" name="comments">
            <Textarea
              id="comments"
              name="comments"
              rows={3}
              defaultValue={request.comments ?? ''}
              maxLength={500}
            />
          </Field>
          <div className="flex justify-end pt-2">
            <Button type="submit">Guardar cambios</Button>
          </div>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

function RejectRequestDialog({
  request,
  step,
}: {
  request: VacationRequestRow;
  step: 'boss' | 'manager' | 'hr';
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
          <XCircle /> Rechazar
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rechazar {request.folio}</DialogTitle>
          <DialogDescription>Indica el motivo para {request.employeeName}.</DialogDescription>
        </DialogHeader>
        <ActionForm action={rejectVacationAction} onSuccess={() => setOpen(false)}>
          <input type="hidden" name="id" value={request.id} />
          <input type="hidden" name="step" value={step} />
          <Field label="Motivo del rechazo" name="reason">
            <Textarea id="reason" name="reason" rows={3} required minLength={3} maxLength={500} />
          </Field>
          <div className="flex justify-end pt-2">
            <Button type="submit" variant="destructive">
              Confirmar rechazo
            </Button>
          </div>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

export function VacationsBoard({ requests, permissions }: VacationsBoardProps) {
  const [filter, setFilter] = React.useState<string>('all');
  const [query, setQuery] = React.useState('');

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.folio.toLowerCase().includes(q) ||
        r.employeeName.toLowerCase().includes(q) ||
        (r.employeeNumber ?? '').toLowerCase().includes(q)
      );
    });
  }, [requests, filter, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Buscar por folio, empleado o no. de empleado…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-sm"
        />
        <NativeSelect
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-56"
        >
          <option value="all">Todos los estados</option>
          {Object.entries(VACATION_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Folio</th>
              <th className="px-4 py-3 font-medium">Empleado</th>
              <th className="px-4 py-3 font-medium">Periodo</th>
              <th className="px-4 py-3 font-medium">Fechas</th>
              <th className="px-4 py-3 font-medium text-right">Días</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No hay solicitudes que coincidan con el filtro.
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const next = getNextStep(r.status);
                const allowApprove = next ? canApproveStep(next.step, permissions) : false;

                return (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">{r.folio}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 shrink-0">
                          {r.avatarUrl && (
                            <AvatarImage src={r.avatarUrl} alt={r.employeeName} className="object-cover" />
                          )}
                          <AvatarFallback className="text-xs font-medium">
                            {initials(r.employeeName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium leading-tight">{r.employeeName}</div>
                          {r.employeeNumber && (
                            <div className="text-xs text-muted-foreground">#{r.employeeNumber}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>Año {r.serviceYear}</span>
                        {r.isAdvance && <Badge variant="secondary">Adelanto</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {r.startDate} al {r.endDate}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{r.requestedDays}</td>
                    <td className="px-4 py-3">
                      <ToneBadge tone={STATUS_TONE[r.status] ?? 'gray'}>
                        {VACATION_STATUS_LABELS[r.status] ?? r.status}
                      </ToneBadge>
                      {r.rejectionReason && (
                        <p className="mt-1 max-w-[200px] truncate text-xs text-muted-foreground" title={r.rejectionReason}>
                          {r.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {allowApprove && next && (
                          <>
                            <ActionForm action={approveVacationAction}>
                              <input type="hidden" name="id" value={r.id} />
                              <input type="hidden" name="step" value={next.step} />
                              <Button type="submit" size="sm">
                                <CheckCircle2 /> {next.label}
                              </Button>
                            </ActionForm>
                            <RejectRequestDialog request={r} step={next.step} />
                          </>
                        )}
                        {permissions.canEdit && <EditRequestDialog request={r} />}
                        {permissions.canPrint && (
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/vacaciones/${r.id}/imprimir`}>
                              <Printer />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}