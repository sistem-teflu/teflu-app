import { Field } from '@/components/forms/action-form';
import { NativeSelect } from '@/components/forms/native-select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DOBLADO_MACHINES } from '../model/types';

interface CatalogOption {
  code: string;
  label: string;
}

interface ProductionFormFieldsProps {
  components: CatalogOption[];
  adjusterName: string;
  detectedTurno: string;
}

export function ProductionFormFields({
  components,
  adjusterName,
  detectedTurno,
}: ProductionFormFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-md border bg-muted/40 p-3 text-sm sm:grid-cols-2">
        <div>
          <span className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Ajustador
          </span>
          <span className="font-medium">{adjusterName}</span>
        </div>
        <div>
          <span className="block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Turno actual (automático)
          </span>
          <span className="font-medium">{detectedTurno}</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Componente" name="componente">
          <NativeSelect id="componente" name="componente" required defaultValue="">
            <option value="" disabled>
              Selecciona un componente…
            </option>
            {components.map((c) => (
              <option key={c.code} value={c.label}>
                {c.label}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Field label="Máquina (Doblado)" name="machineCode">
          <NativeSelect id="machineCode" name="machineCode" required defaultValue="">
            <option value="" disabled>
              Selecciona una máquina…
            </option>
            {DOBLADO_MACHINES.map((machine) => (
              <option key={machine} value={machine}>
                {machine}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Field label="Piezas trabajadas" name="pieces">
          <Input
            id="pieces"
            name="pieces"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="0"
            required
          />
        </Field>

        <div className="pb-1">
          <label
            htmlFor="hadChange"
            className="flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-sm"
          >
            <span className="font-medium">¿Hubo cambio?</span>
            <span className="relative inline-flex items-center">
              <input id="hadChange" name="hadChange" type="checkbox" className="peer sr-only" />
              <span className="h-6 w-11 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
              <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-background shadow-sm transition-transform peer-checked:translate-x-5" />
            </span>
          </label>
        </div>
      </div>

      <Field label="Comentarios" name="comments" hint="Opcional.">
        <Textarea
          id="comments"
          name="comments"
          rows={3}
          maxLength={1000}
          placeholder="Observaciones del turno o del cambio realizado…"
        />
      </Field>
    </div>
  );
}