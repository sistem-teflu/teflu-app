'use client';

import * as React from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { ActionState } from '@/lib/action';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type ButtonProps = React.ComponentProps<typeof Button>;

// Piezas reutilizables para TODOS los formularios de la app (vista ↔ controlador).
//
//   <ActionForm action={miAction} onSuccess={() => ...}>
//     <Field label="Nombre" name="name"><Input id="name" name="name" /></Field>
//     <SubmitButton>Guardar</SubmitButton>
//   </ActionForm>
//
// ActionForm conecta el formulario con la Server Action (useActionState), muestra
// el toast de éxito / error en línea y preserva los campos si hay error.
// Para formularios dentro de un modal usa <FormDialog> (form-dialog.tsx), que ya incluye esto.

const FormStateContext = React.createContext<ActionState>(null);
const FormPendingContext = React.createContext<boolean>(false);

interface ActionFormProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, 'action'> {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Si es true, no muestra el mensaje global (útil cuando el mensaje se muestra en otro lado). */
  hideMessage?: boolean;
  /** Se llama una vez cuando la action termina con éxito (ej. para cerrar un modal). */
  onSuccess?: () => void;
}

/** Formulario conectado a una Server Action. */
export function ActionForm({ action, children, className, hideMessage, onSuccess, onSubmit, ...props }: ActionFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = React.useActionState(action, null);

  // Guardamos el callback en una ref para no re-ejecutar el efecto si el padre cambia la función.
  const onSuccessRef = React.useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  React.useEffect(() => {
    if (!state?.ok) return;
    if (state.message && !hideMessage) {
      toast.success(state.message);
    }
    onSuccessRef.current?.();
    if (state.redirectTo) {
      router.push(state.redirectTo);
    } else {
      router.refresh();
    }
  }, [state, router, hideMessage]);

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    onSubmit?.(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    React.startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <FormStateContext.Provider value={state}>
      <FormPendingContext.Provider value={isPending}>
        <form {...props} onSubmit={handleSubmit} className={cn('space-y-4', className)}>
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
      </FormPendingContext.Provider>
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
  const contextPending = React.useContext(FormPendingContext);
  const { pending: statusPending } = useFormStatus();
  const pending = contextPending || statusPending;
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