'use client';

import { ActionForm, Field, SubmitButton } from '@/components/forms/action-form';
import { Input } from '@/components/ui/input';
import { loginAction } from '@/lib/auth/actions';

/** Formulario de acceso (vista). La lógica de seguridad vive en loginAction (controlador). */
export function LoginForm({ next }: { next?: string }) {
  return (
    <ActionForm action={loginAction}>
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="Correo electrónico" name="email">
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus inputMode="email" />
      </Field>
      <Field label="Contraseña" name="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full">Entrar</SubmitButton>
    </ActionForm>
  );
}
