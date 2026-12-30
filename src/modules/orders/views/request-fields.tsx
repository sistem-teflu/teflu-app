'use client';

import * as React from 'react';
import { Field } from '@/components/forms/action-form';
import { NativeSelect } from '@/components/forms/native-select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CatalogField } from './catalog-field';
import { PartNumberCombobox, type PartNumberOption } from './part-number-combobox';

export interface CatalogOptions {
  machines: Array<{ code: string; label: string; processCode?: string | null }>;
  procesos: Array<{ code: string; label: string }>;
  partNumbers?: PartNumberOption[];
  turnos: Array<{ code: string; label: string }>;
}

export interface RequestDefaults {
  requesterName?: string;
  machineCode?: string;
  proceso?: string;
  partNumber?: string | null;
  turno?: string;
  stopCause?: boolean;
  description?: string;
}

/**
 * Campos de la "solicitud" (mitad superior de la hoja). Se reutilizan al crear una orden
 * y al editarla, así cualquier campo nuevo se agrega en un solo lugar.
 */
export function RequestFields({ options, defaults = {} }: { options: CatalogOptions; defaults?: RequestDefaults }) {
  const [machineCode, setMachineCode] = React.useState(defaults.machineCode ?? '');
  const [proceso, setProceso] = React.useState(defaults.proceso ?? '');

  const handleMachineChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCode = e.target.value;
    setMachineCode(selectedCode);

    const machine = options.machines.find((m) => m.code === selectedCode);
    if (machine?.processCode) {
      // Busca coincidencia por código (sin importar mayúsculas/minúsculas)
      const matched = options.procesos.find(
        (p) => p.code.toLowerCase() === machine.processCode?.toLowerCase(),
      );
      setProceso(matched ? matched.code : machine.processCode);
    }
  };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre del solicitante" name="requesterName" className="sm:col-span-2">
          <Input id="requesterName" name="requesterName" defaultValue={defaults.requesterName} required maxLength={120} />
        </Field>

        <Field label="Máquina" name="machineCode">
          <NativeSelect
            id="machineCode"
            name="machineCode"
            value={machineCode}
            onChange={handleMachineChange}
            required
          >
            <option value="">Selecciona una máquina</option>
            {options.machines.map((m) => (
              <option key={m.code} value={m.code}>
                {m.code}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Field label="Proceso" name="proceso">
          <NativeSelect
            id="proceso"
            name="proceso"
            value={proceso}
            onChange={(e) => setProceso(e.target.value)}
            required
          >
            <option value="">Selecciona un proceso</option>
            {options.procesos.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Field label="Número de parte" name="partNumber">
          <PartNumberCombobox
            name="partNumber"
            options={options.partNumbers ?? []}
            defaultValue={defaults?.partNumber ?? ''}
          />
        </Field>
        
        <Field label="Turno" name="turno">
          <NativeSelect
            id="turno"
            name="turno"
            defaultValue={defaults.turno ?? ''}
            required
          >
            <option value="">Selecciona un turno</option>
            {options.turnos.map((t) => (
              <option key={t.code} value={t.code}>
                {t.label}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium leading-none">¿Causa paro?</legend>
          <div className="flex h-10 items-center gap-6">
            {(['si', 'no'] as const).map((value) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="stopCause"
                  value={value}
                  required
                  defaultChecked={(defaults.stopCause ?? false) === (value === 'si')}
                  className="h-4 w-4 accent-[hsl(var(--primary))]"
                />
                {value === 'si' ? 'Sí' : 'No'}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <Field label="Descripción del problema" name="description">
        <Textarea id="description" name="description" defaultValue={defaults.description} required minLength={5} maxLength={1000} rows={4} />
      </Field>
    </>
  );
}