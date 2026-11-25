'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import type { Button } from '@/components/ui/button';
import type { ActionState } from '@/lib/action';
import { cn } from '@/lib/utils';
import { ActionForm, SubmitButton } from './action-form';

interface FormDialogProps {
  /** Elemento que abre el modal, normalmente un <Button>. */
  trigger: React.ReactNode;
  title: string;
  description?: string;
  /** Server Action que procesa el formulario. */
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Campos del formulario. */
  children: React.ReactNode;
  /** Texto del botón de envío por defecto. */
  submitLabel?: string;
  submitVariant?: React.ComponentProps<typeof Button>['variant'];
  /** Reemplaza el botón de envío por defecto (ej. cuando hay dos botones: "Guardar" y "Terminar"). */
  footer?: React.ReactNode;
  size?: 'md' | 'lg';
  /** Abre el modal al cargar la página (ej. cuando llegas con ?nueva=1). */
  defaultOpen?: boolean;
}

/**
 * Modal con un formulario conectado a una Server Action (el patrón de TODOS los formularios de la app).
 * - Se cierra solo cuando la action termina con éxito (los errores se muestran dentro del modal).
 * - Al cerrarse se desmonta el formulario, así que al reabrirlo está limpio.
 *
 * Uso:
 *   <FormDialog trigger={<Button>Nuevo</Button>} title="Nuevo usuario" action={createUserAction}>
 *     <Field label="Nombre" name="name"><Input id="name" name="name" /></Field>
 *   </FormDialog>
 */
export function FormDialog({
  trigger,
  title,
  description,
  action,
  children,
  submitLabel = 'Guardar',
  submitVariant,
  footer,
  size = 'md',
  defaultOpen = false,
}: FormDialogProps) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn('max-h-[90vh] overflow-y-auto', size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {/* Radix exige una descripción para accesibilidad; si no hay, se oculta visualmente. */}
          <DialogDescription className={description ? undefined : 'sr-only'}>{description ?? title}</DialogDescription>
        </DialogHeader>
        <ActionForm action={action} onSuccess={() => setOpen(false)}>
          {children}
          <DialogFooter>{footer ?? <SubmitButton variant={submitVariant}>{submitLabel}</SubmitButton>}</DialogFooter>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
