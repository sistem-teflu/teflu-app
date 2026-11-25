import { Field } from '@/components/forms/action-form';
import { NativeSelect } from '@/components/forms/native-select';
import { Input } from '@/components/ui/input';

interface CatalogFieldProps {
  label: string;
  name: string;
  /** Opciones activas del catálogo. Si está vacío se muestra un campo de texto libre. */
  options: Array<{ code: string; label: string }>;
  defaultValue?: string;
  className?: string;
}

/**
 * Campo alimentado por un catálogo (máquina, proceso, turno).
 * - Con catálogo: lista desplegable. Si el valor actual ya no existe en el catálogo
 *   (ej. máquina dada de baja) se conserva como opción para no perder el dato histórico.
 * - Sin catálogo: texto libre (así la app funciona aunque aún no captures catálogos).
 */
export function CatalogField({ label, name, options, defaultValue, className }: CatalogFieldProps) {
  const hasCurrent = !defaultValue || options.some((o) => o.code === defaultValue);

  return (
    <Field label={label} name={name} className={className}>
      {options.length === 0 ? (
        <Input id={name} name={name} defaultValue={defaultValue} required maxLength={60} />
      ) : (
        <NativeSelect id={name} name={name} defaultValue={defaultValue ?? ''} required>
          <option value="" disabled>
            Selecciona…
          </option>
          {!hasCurrent && <option value={defaultValue}>{defaultValue}</option>}
          {options.map((o) => (
            <option key={o.code} value={o.code}>
              {o.label && o.label !== o.code ? `${o.code} — ${o.label}` : o.code}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}
