'use client';

import * as React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/forms/native-select';
import { PartNumberCombobox, type PartNumberOption } from '@/modules/orders/views/part-number-combobox';
import {
  COMPONENTS,
  THICKNESS_LIMIT_MM,
  getThicknessStatus,
  type ComponentCode,
} from '../model/components';
import { createComponentCaptureAction } from '../controller/actions';

interface CaptureFormProps {
  machines: Array<{ code: string; label: string }>;
  partNumbers: PartNumberOption[];
  adjusterName: string;
  detectedTurno: string;
}

interface ComponentEntry {
  hadChange: boolean;
  thickness: string;
  comments: string;
}

const INITIAL_ENTRIES: Record<ComponentCode, ComponentEntry> = {
  waiper: { hadChange: false, thickness: '', comments: '' },
  mandril: { hadChange: false, thickness: '', comments: '' },
  placa_bronce_guia: { hadChange: false, thickness: '', comments: '' },
  placa_bronce_mordaza: { hadChange: false, thickness: '', comments: '' },
};

export function CaptureForm({ machines, partNumbers, adjusterName, detectedTurno }: CaptureFormProps) {
  const [machineCode, setMachineCode] = React.useState('');
  const [pieces, setPieces] = React.useState('');
  const [entries, setEntries] = React.useState<Record<ComponentCode, ComponentEntry>>(INITIAL_ENTRIES);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ ok: boolean; message: string } | null>(null);

  const updateEntry = (code: ComponentCode, patch: Partial<ComponentEntry>) => {
    setEntries((prev) => ({ ...prev, [code]: { ...prev[code], ...patch } }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    const formData = new FormData(e.currentTarget);
    const partNumber = String(formData.get('partNumber') ?? '').trim();

    if (!machineCode || !partNumber || pieces === '') {
      setFeedback({ ok: false, message: 'Completa máquina, número de parte y piezas.' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await createComponentCaptureAction({
        machineCode,
        partNumber,
        pieces: Number(pieces),
        items: COMPONENTS.map((c) => ({
          component: c.code,
          hadChange: entries[c.code].hadChange,
          thicknessMm:
            c.hasThickness && entries[c.code].thickness.trim() !== ''
              ? Number(entries[c.code].thickness)
              : null,
          comments: entries[c.code].comments.trim() || null,
        })),
      });
      setFeedback(result);
      if (result.ok) {
        setPieces('');
        setEntries(INITIAL_ENTRIES);
      }
    } catch {
      setFeedback({ ok: false, message: 'No se pudo guardar el registro.' });
    } finally {
      setSubmitting(false);
    }
  };

  const singleComponents = COMPONENTS.filter((c) => !c.group);
  const bronzeComponents = COMPONENTS.filter((c) => c.group === 'PLACA DE BRONCE');

  const renderRow = (c: (typeof COMPONENTS)[number]) => {
    const entry = entries[c.code];
    const parsedThickness = entry.thickness.trim() !== '' ? Number(entry.thickness) : null;
    const status = c.hasThickness ? getThicknessStatus(parsedThickness) : null;

    return (
      <div
        key={c.code}
        className="grid grid-cols-1 items-center gap-3 py-2.5 sm:grid-cols-[150px_90px_110px_1fr]"
      >
        <span className="text-sm font-medium">{c.label}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={entry.hadChange}
            aria-label={`Hubo cambio en ${c.label}`}
            onClick={() => updateEntry(c.code, { hadChange: !entry.hadChange })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              entry.hadChange ? 'bg-primary' : 'bg-input'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition-transform ${
                entry.hadChange ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
          <span className="text-xs text-muted-foreground sm:hidden">
            {entry.hadChange ? 'Sí hubo cambio' : 'Sin cambio'}
          </span>
        </div>

        <div>
          {c.hasThickness ? (
            <div className="space-y-1">
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="mm"
                aria-label={`Espesor ${c.label} en mm`}
                value={entry.thickness}
                onChange={(e) => updateEntry(c.code, { thickness: e.target.value })}
                className={
                  status === 'critical'
                    ? 'border-red-500 ring-1 ring-red-500'
                    : status === 'warning'
                      ? 'border-amber-500 ring-1 ring-amber-500'
                      : ''
                }
              />
              {status === 'critical' && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-red-600">
                  <AlertTriangle className="h-3 w-3" /> Límite ({THICKNESS_LIMIT_MM} mm)
                </p>
              )}
              {status === 'warning' && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-amber-600">
                  <AlertTriangle className="h-3 w-3" /> Próximo a cambio
                </p>
              )}
            </div>
          ) : (
            <span className="hidden text-xs text-muted-foreground sm:inline">—</span>
          )}
        </div>

        <Input
          type="text"
          placeholder="Comentarios"
          value={entry.comments}
          onChange={(e) => updateEntry(c.code, { comments: e.target.value })}
          maxLength={300}
        />
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Ajustador: <strong className="text-foreground">{adjusterName}</strong>
        </span>
        <span>
          Turno detectado: <strong className="text-foreground">{detectedTurno}</strong>
        </span>
      </div>

      {/* Fila superior: Máquina | No. Parte | Piezas */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="machineCode" className="mb-1 block text-xs font-medium">
            Máquina
          </label>
          <NativeSelect
            id="machineCode"
            name="machineCode"
            value={machineCode}
            onChange={(e) => setMachineCode(e.target.value)}
            required
          >
            <option value="" disabled>
              Selecciona máquina…
            </option>
            {machines.map((m) => (
              <option key={m.code} value={m.code}>
                {m.code === m.label ? m.code : `${m.code} — ${m.label}`}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div>
          <label htmlFor="partNumber" className="mb-1 block text-xs font-medium">
            No. Parte
          </label>
          <PartNumberCombobox name="partNumber" options={partNumbers} />
        </div>

        <div>
          <label htmlFor="pieces" className="mb-1 block text-xs font-medium">
            Piezas
          </label>
          <Input
            id="pieces"
            name="pieces"
            type="number"
            min="0"
            placeholder="0"
            value={pieces}
            onChange={(e) => setPieces(e.target.value)}
            required
          />
        </div>
      </div>

      {/* Encabezados de la lista */}
      <div className="hidden grid-cols-[150px_90px_110px_1fr] gap-3 border-b pb-2 text-xs font-semibold text-muted-foreground sm:grid">
        <span>Componente</span>
        <span>Hubo cambio</span>
        <span>Espesor (mm)</span>
        <span>Comentarios</span>
      </div>

      {/* Componentes individuales: WAIPER, MANDRIL */}
      <div className="divide-y">{singleComponents.map(renderRow)}</div>

      {/* Bloque agrupado: PLACA DE BRONCE */}
      <div className="rounded-md border p-3 sm:flex sm:gap-4">
        <div className="mb-2 flex items-center justify-center rounded bg-muted px-2 py-1 text-xs font-semibold tracking-wider text-muted-foreground sm:mb-0 sm:w-8 sm:shrink-0 sm:[writing-mode:vertical-rl] sm:rotate-180">
          PLACA DE BRONCE
        </div>
        <div className="flex-1 divide-y">{bronzeComponents.map(renderRow)}</div>
      </div>

      {feedback && (
        <p
          className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
            feedback.ok
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {feedback.message}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? 'Guardando…' : 'Guardar registro'}
        </Button>
      </div>
    </form>
  );
}