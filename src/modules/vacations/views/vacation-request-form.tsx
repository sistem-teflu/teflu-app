'use client';

import * as React from 'react';
import { AlertCircle, CalendarDays } from 'lucide-react';
import { ActionForm, Field } from '@/components/forms/action-form';
import { NativeSelect } from '@/components/forms/native-select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { createVacationAction } from '../controller/actions';
import {
  calculateVacationBalance,
  calculateVacationRange,
} from '../lib/calculator';
import { Button } from '@/components/ui/button';

export interface VacationFormProps {
  currentServiceYears: number;
  restDays: number[];
  holidays: string[];
  takenByYear: Record<number, number>;
  defaultServiceYear?: number;
  onSuccess?: () => void;
}

export function VacationRequestForm({
  currentServiceYears,
  restDays,
  holidays,
  takenByYear,
  defaultServiceYear,
  onSuccess,
}: VacationFormProps) {
  const maxYear = Math.max(1, currentServiceYears + 1);
  const initialYear = defaultServiceYear ?? Math.max(1, currentServiceYears);

  const [serviceYear, setServiceYear] = React.useState<number>(initialYear);
  const [startDate, setStartDate] = React.useState<string>('');
  const [endDate, setEndDate] = React.useState<string>('');
  const [returnDate, setReturnDate] = React.useState<string>('');

  const range = React.useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) {
      return { requestedDays: 0, excludedDays: [], suggestedReturnDate: '' };
    }
    return calculateVacationRange(startDate, endDate, restDays, holidays);
  }, [startDate, endDate, restDays, holidays]);

  React.useEffect(() => {
    if (range.suggestedReturnDate) {
      setReturnDate(range.suggestedReturnDate);
    }
  }, [range.suggestedReturnDate]);

  const takenBefore = takenByYear[serviceYear] ?? 0;
  const summary = calculateVacationBalance({
    serviceYear,
    currentServiceYears,
    takenDaysBefore: takenBefore,
    requestedDays: range.requestedDays,
  });

  const periodOptions = React.useMemo(() => {
    const list: number[] = [];
    for (let y = 1; y <= maxYear; y++) list.push(y);
    return list;
  }, [maxYear]);

  const insufficientBalance = range.requestedDays > 0 && summary.remainingDays < 0;

  return (
    <ActionForm
      action={createVacationAction}
      onSuccess={onSuccess}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Solicito vacaciones del año" name="serviceYear">
          <NativeSelect
            id="serviceYear"
            name="serviceYear"
            value={String(serviceYear)}
            onChange={(e) => setServiceYear(Number(e.target.value))}
            required
          >
            {periodOptions.map((y) => (
              <option key={y} value={y}>
                Año {y} {y > currentServiceYears ? '(Adelanto)' : ''}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <div className="flex items-end pb-2">
          {summary.isAdvance && (
            <Badge variant="secondary" className="gap-1.5 text-xs">
              <AlertCircle className="size-3.5" />
              Adelanto de periodo (Año {serviceYear})
            </Badge>
          )}
        </div>

        <Field label="Desde" name="startDate">
          <Input
            id="startDate"
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => {
              const next = e.target.value;
              setStartDate(next);
              if (!endDate || endDate < next) setEndDate(next);
            }}
            required
          />
        </Field>

        <Field label="Hasta" name="endDate">
          <Input
            id="endDate"
            name="endDate"
            type="date"
            min={startDate || undefined}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </Field>

        <Field
          label="Regresa el día"
          name="returnDate"
          hint="Sugerido automáticamente omitiendo descansos y festivos."
        >
          <Input
            id="returnDate"
            name="returnDate"
            type="date"
            min={endDate || startDate || undefined}
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            required
          />
        </Field>
      </div>

      {/* Desglose en vivo (a - e) */}
      <div className="rounded-lg border bg-muted/30 p-3 text-sm">
        <div className="mb-2 flex items-center gap-2 font-medium">
          <CalendarDays className="size-4 text-muted-foreground" />
          Resumen del cálculo (Año {serviceYear})
        </div>
        <dl className="grid grid-cols-2 gap-y-1.5 sm:grid-cols-[1fr_auto] sm:gap-x-6">
          <dt className="text-muted-foreground">a) Días que corresponden</dt>
          <dd className="text-right font-medium">{summary.entitledDays}</dd>

          <dt className="text-muted-foreground">b) Días disfrutados (aprobados)</dt>
          <dd className="text-right font-medium">- {summary.takenDaysBefore}</dd>

          <dt className="text-muted-foreground">c) Saldo disponible (a - b)</dt>
          <dd className="text-right font-semibold">{summary.balanceBefore}</dd>

          <dt className="text-muted-foreground">d) Días de esta solicitud</dt>
          <dd className="text-right font-semibold text-primary">- {summary.requestedDays}</dd>

          <dt className="border-t pt-1.5 font-medium">e) Pendientes por disfrutar (c - d)</dt>
          <dd
            className={`border-t pt-1.5 text-right font-bold ${
              insufficientBalance ? 'text-destructive' : ''
            }`}
          >
            {summary.remainingDays}
          </dd>
        </dl>

        {range.excludedDays.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Días excluidos ({range.excludedDays.length}):{' '}
            {range.excludedDays.map((d) => `${d.date} (${d.reason})`).join(', ')}.
          </p>
        )}

        {insufficientBalance && (
          <p className="mt-2 text-xs font-medium text-destructive">
            Saldo insuficiente para cubrir los {summary.requestedDays} días seleccionados.
          </p>
        )}
      </div>

      <Field label="Comentarios" name="comments">
        <Textarea
          id="comments"
          name="comments"
          maxLength={500}
          rows={3}
          placeholder="Notas adicionales para tu jefe directo o RH (opcional)"
        />
      </Field>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={insufficientBalance}>
          Firmar y enviar solicitud
        </Button>
      </div>
    </ActionForm>
  );
}