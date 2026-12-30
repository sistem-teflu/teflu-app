'use client';

import { CalendarCog, Trash2 } from 'lucide-react';
import { ActionForm, Field } from '@/components/forms/action-form';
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
import { addHolidayAction, deleteHolidayAction } from '../controller/actions';
import type { HolidayRow } from '../model/repository';

export function HolidaysManager({ holidays }: { holidays: HolidayRow[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <CalendarCog /> Días festivos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catálogo de días festivos</DialogTitle>
          <DialogDescription>
            Estos días se excluyen automáticamente del cálculo de vacaciones.
          </DialogDescription>
        </DialogHeader>

        <ActionForm action={addHolidayAction} className="space-y-3 border-b pb-4">
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <Field label="Fecha" name="holidayDate">
              <Input id="holidayDate" name="holidayDate" type="date" required />
            </Field>
            <Field label="Nombre" name="name">
              <Input id="name" name="name" placeholder="Ej. Día del Trabajo" required maxLength={120} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              Guardar festivo
            </Button>
          </div>
        </ActionForm>

        <ul className="divide-y text-sm">
          {holidays.map((h) => (
            <li key={h.holidayDate} className="flex items-center justify-between py-2">
              <div>
                <span className="font-mono text-xs text-muted-foreground">{h.holidayDate}</span>
                <span className="ml-3 font-medium">{h.name}</span>
              </div>
              <ActionForm action={deleteHolidayAction}>
                <input type="hidden" name="holidayDate" value={h.holidayDate} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={`Eliminar ${h.name}`}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </ActionForm>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}