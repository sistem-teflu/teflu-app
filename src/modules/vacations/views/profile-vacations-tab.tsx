'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarPlus, Printer } from 'lucide-react';
import { ToneBadge } from '@/components/common/tone-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { getEntitledDays, VACATION_STATUS_LABELS } from '../lib/calculator';
import type { EmployeeVacationProfile, VacationRequestRow } from '../model/repository';
import { VacationRequestForm } from './vacation-request-form';

const STATUS_TONE: Record<string, 'green' | 'amber' | 'red' | 'gray'> = {
  aprobada: 'green',
  pendiente_jefe: 'amber',
  pendiente_gerente: 'amber',
  pendiente_rh: 'amber',
  rechazada: 'red',
};

export interface ProfileVacationsTabProps {
  profile: EmployeeVacationProfile;
  currentServiceYears: number;
  takenByYear: Record<number, number>;
  holidays: string[];
  requests: VacationRequestRow[];
  canCreate: boolean;
}

export function ProfileVacationsTab({
  profile,
  currentServiceYears,
  takenByYear,
  holidays,
  requests,
  canCreate,
}: ProfileVacationsTabProps) {
  const [open, setOpen] = React.useState(false);

  const activeYear = Math.max(1, currentServiceYears);
  const entitled = getEntitledDays(activeYear);
  const taken = takenByYear[activeYear] ?? 0;
  const available = entitled - taken;

  if (!profile.hireDate) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Aún no tienes una <strong>fecha de ingreso</strong> registrada en tu perfil laboral.
          Solicita a Recursos Humanos que complete tus datos para calcular tus vacaciones.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tarjetas resumen del periodo actual */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Años de servicio
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{currentServiceYears}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Días correspondientes (Año {activeYear})
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{entitled}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Días disfrutados
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{taken}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Saldo disponible
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">{available}</CardContent>
        </Card>
      </div>

      {/* Encabezado de historial + botón de solicitud */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Mis solicitudes de vacaciones</h3>
          <p className="text-sm text-muted-foreground">
            Ingreso: {profile.hireDate}
            {profile.employeeNumber ? ` · No. empleado: ${profile.employeeNumber}` : ''}
          </p>
        </div>

        {canCreate && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <CalendarPlus /> Solicitar vacaciones
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
              <DialogHeader>
                <DialogTitle>Nueva solicitud de vacaciones</DialogTitle>
                <DialogDescription>
                  Al enviar quedará registrada tu firma digital. El saldo se descuenta cuando RH aprueba.
                </DialogDescription>
              </DialogHeader>
              <VacationRequestForm
                currentServiceYears={currentServiceYears}
                restDays={profile.restDays}
                holidays={holidays}
                takenByYear={takenByYear}
                onSuccess={() => setOpen(false)}
              />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Tabla de historial */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Folio</th>
              <th className="px-4 py-3 font-medium">Periodo</th>
              <th className="px-4 py-3 font-medium">Fechas</th>
              <th className="px-4 py-3 font-medium text-right">Días</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {requests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  Todavía no tienes solicitudes de vacaciones registradas.
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{r.folio}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span>Año {r.serviceYear}</span>
                      {r.isAdvance && <Badge variant="secondary">Adelanto</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.startDate} al {r.endDate}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{r.requestedDays}</td>
                  <td className="px-4 py-3">
                    <ToneBadge tone={STATUS_TONE[r.status] ?? 'gray'}>
                      {VACATION_STATUS_LABELS[r.status] ?? r.status}
                    </ToneBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/vacaciones/${r.id}/imprimir`}>
                        <Printer /> Formato
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}