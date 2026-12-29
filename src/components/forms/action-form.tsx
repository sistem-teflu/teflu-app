'use client';

import * as React from 'react';
import { useFormStatus } from 'react-dom';
import { Loader2 } from 'lucide-react';
import type { ActionState } from '@/lib/action';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

type ButtonProps = React.ComponentProps<typeof Button>;

// Piezas reutilizables para TODOS los formularios de la app (vista ↔ controlador).
//
//   <ActionForm action={miAction} onSuccess={() => ...}>
//     <Field label="Nombre" name="name"><Input id="name" name="name" /></Field>
//     <SubmitButton>Guardar</SubmitButton>
//   </ActionForm>
//
// ActionForm conecta el formulario con la Server Action (useActionState) y muestra
// el mensaje de éxito/error y los errores por campo automáticamente.
// Para formularios dentro de un modal usa <FormDialog> (form-dialog.tsx), que ya incluye esto.

const FormStateContext = React.createContext<ActionState>(null);

interface ActionFormProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, 'action'> {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Si es true, no muestra el mensaje global (útil cuando el mensaje se muestra en otro lado). */
  hideMessage?: boolean;
  /** Se llama una vez cuando la action termina con éxito (ej. para cerrar un modal). */
  onSuccess?: () => void;
}

/** Formulario conectado a una Server Action. */
export function ActionForm({ action, children, className, hideMessage, onSuccess, ...props }: ActionFormProps) {
  const router = useRouter();
  const [state, formAction] = React.useActionState(action, null);

  // Guardamos el callback en una ref para no re-ejecutar el efecto si el padre cambia la función.
  const onSuccessRef = React.useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  React.useEffect(() => {
    if (!state?.ok) return;
    onSuccessRef.current?.();
    if (state.redirectTo) {
      router.push(state.redirectTo);
    } else {
      router.refresh();
    }
  }, [state, router]);

  return (
    <FormStateContext.Provider value={state}>
      <form action={formAction} className={cn('space-y-4', className)} {...props}>
        {children}
        {!hideMessage && state?.message && (
          <p
            role={state.ok ? 'status' : 'alert'}
            className={cn(
              'rounded-md border px-3 py-2 text-sm',
              state.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800',
            )}
          >
            {state.message}
          </p>
        )}
      </form>
    </FormStateContext.Provider>
  );
}

/** Muestra el error de un campo (lo lee del estado del ActionForm más cercano). */
export function FieldError({ name }: { name: string }) {
  const state = React.useContext(FormStateContext);
  const errors = state?.fieldErrors?.[name];
  if (!errors?.length) return null;
  return (
    <p role="alert" className="text-xs text-destructive">
      {errors[0]}
    </p>
  );
}

/** Etiqueta + campo + error, apilados. */
export function Field({
  label,
  name,
  hint,
  className,
  children,
}: {
  label: string;
  name: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <FieldError name={name} />
    </div>
  );
}

/** Botón de envío: se deshabilita y muestra un spinner mientras la action se ejecuta. */
export function SubmitButton({ children, disabled, ...props }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

/** Botón de envío que pide confirmación antes de enviar (acciones irreversibles como firmar). */
export function ConfirmSubmitButton({
  confirmText,
  onClick,
  ...props
}: ButtonProps & { confirmText: string }) {
  return (
    <SubmitButton
      {...props}
      onClick={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
        onClick?.(event);
      }}
    />
  );
}
