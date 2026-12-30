import type { Metadata } from 'next';
import { UserPlus } from 'lucide-react';
import { DataTable } from '@/components/data-table/data-table';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requirePermission } from '@/lib/auth/dal';
import { createUserAction } from '@/modules/admin/controller/actions';
import { listUsers } from '@/modules/admin/model/users';
import { userColumns, type UserTableRow } from '@/modules/admin/views/users-columns';
import { RoleOptions } from '@/modules/admin/views/role-options';

export const metadata: Metadata = { title: 'Usuarios' };

/** Administración de usuarios y roles. Solo para quien tenga el permiso 'users:manage'. */
export default async function UsersPage() {
  const me = await requirePermission('users:manage');
  const users = await listUsers();

  // La tabla recibe solo datos simples: las fechas viajan como ISO y el bloqueo como booleano.
  const rows: UserTableRow[] = users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    active: u.active,
    avatarUrl: u.avatarUrl,
    mustChangePassword: u.mustChangePassword,
    locked: Boolean(u.lockedUntil && u.lockedUntil.getTime() > Date.now()),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    isSelf: u.id === me.id,
  }));

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Crea cuentas, asigna roles y restablece contraseñas."
        actions={
          <FormDialog
            trigger={
              <Button>
                <UserPlus /> Nuevo usuario
              </Button>
            }
            title="Nuevo usuario"
            description="Entrégale la contraseña temporal; deberá cambiarla al entrar."
            action={createUserAction}
            submitLabel="Crear usuario"
          >
            <Field label="Nombre completo" name="name">
              <Input id="name" name="name" required minLength={2} maxLength={120} />
            </Field>
            <Field label="Correo electrónico" name="email">
              <Input id="email" name="email" type="email" required autoComplete="off" />
            </Field>
            <Field label="Rol" name="role">
              <NativeSelect id="role" name="role" required defaultValue="">
                <option value="" disabled>
                  Selecciona…
                </option>
                <RoleOptions />
              </NativeSelect>
            </Field>
            <Field label="Contraseña temporal" name="password" hint="Mínimo 4 caracteres.">
              <Input id="password" name="password" type="text" autoComplete="off" required minLength={4} />
            </Field>
          </FormDialog>
        }
      />

      <DataTable columns={userColumns} data={rows} searchPlaceholder="Buscar nombre, correo o rol…" />
    </>
  );
}
