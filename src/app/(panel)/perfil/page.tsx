import type { Metadata } from 'next';
import { KeyRound } from 'lucide-react';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { changePasswordAction } from '@/lib/auth/actions';
import { requireUser } from '@/lib/auth/dal';
import { isRole, ROLE_LABELS } from '@/lib/auth/permissions';

export const metadata: Metadata = { title: 'Mi perfil' };

/**
 * Perfil del usuario: datos básicos y cambio de contraseña (en un modal).
 * Es la única página accesible cuando el usuario está obligado a cambiar su contraseña
 * (por eso usa allowPasswordChange y abre el modal automáticamente).
 */
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ forzar?: string }> }) {
  const user = await requireUser({ allowPasswordChange: true });
  const { forzar } = await searchParams;
  const forced = Boolean(forzar) || user.mustChangePassword;

  return (
    <>
      <PageHeader
        title="Mi perfil"
        actions={
          <FormDialog
            defaultOpen={forced}
            trigger={
              <Button>
                <KeyRound /> Cambiar contraseña
              </Button>
            }
            title="Cambiar contraseña"
            description="Debe tener de minimo 4 caracteres."
            action={changePasswordAction}
            submitLabel="Actualizar contraseña"
          >
            <Field label="Contraseña actual" name="currentPassword">
              <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
            </Field>
            <Field label="Nueva contraseña" name="newPassword" hint="minimo 4 caracteres.">
              <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={4} />
            </Field>
            <Field label="Confirmar nueva contraseña" name="confirmPassword">
              <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
            </Field>
          </FormDialog>
        }
      />

      {forced && (
        <p role="alert" className="mb-4 max-w-xl rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Por seguridad debes cambiar tu contraseña antes de usar el sistema.
        </p>
      )}

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Datos de la cuenta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Nombre</p>
            <p className="font-medium">{user.name}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Correo</p>
            <p className="break-all font-medium">{user.email}</p>
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Rol</p>
            <Badge variant="secondary">{isRole(user.role) ? ROLE_LABELS[user.role] : user.role}</Badge>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
