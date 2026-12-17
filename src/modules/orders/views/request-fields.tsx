import { Field } from '@/components/forms/action-form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CatalogField } from './catalog-field';
import { PartNumberCombobox, type PartNumberOption } from './part-number-combobox';

export interface CatalogOptions {
  machines: Array<{ code: string; label: string }>;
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
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre del solicitante" name="requesterName" className="sm:col-span-2">
          <Input id="requesterName" name="requesterName" defaultValue={defaults.requesterName} required maxLength={120} />
        </Field>
        <CatalogField label="Código de la máquina" name="machineCode" options={options.machines} defaultValue={defaults.machineCode} />
        <CatalogField label="Proceso" name="proceso" options={options.procesos} defaultValue={defaults.proceso} />
        <Field label="Número de parte" name="partNumber">
          <PartNumberCombobox
            name="partNumber"
            options={options.partNumbers ?? []}
            defaultValue={defaults?.partNumber ?? ''}
          />
        </Field>
        <CatalogField label="Turno" name="turno" options={options.turnos} defaultValue={defaults.turno} />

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
