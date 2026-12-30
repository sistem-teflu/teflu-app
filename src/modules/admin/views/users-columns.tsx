'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { KeyRound, Pencil } from 'lucide-react';
import { ToneBadge } from '@/components/common/tone-badge';
import { Field } from '@/components/forms/action-form';
import { FormDialog } from '@/components/forms/form-dialog';
import { NativeSelect } from '@/components/forms/native-select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isRole, ROLE_LABELS } from '@/lib/auth/permissions';
import { formatDateTime } from '@/lib/datetime';
import { initials } from '@/lib/strings';
import { resetPasswordAction, updateUserAction } from '../controller/actions';
import { RoleOptions } from './role-options';

export interface UserTableRow {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  avatarUrl: string | null;
  mustChangePassword: boolean;
  locked: boolean;
  lastLoginAt: string | null;
  isSelf: boolean;
}

function UserActions({ user }: { user: UserTableRow }) {
  return (
    <div className="flex justify-end gap-1">
      <FormDialog
        trigger={
          <Button variant="outline" size="sm">
            <Pencil /> Editar
          </Button>
        }
        title="Editar usuario"
        description={user.email}
        action={updateUserAction}
        submitLabel="Guardar cambios"
      >
        <input type="hidden" name="id" value={user.id} />
        <Field label="Nombre" name="name">
          <Input id="name" name="name" defaultValue={user.name} required minLength={2} maxLength={120} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rol" name="role">
            <NativeSelect id="role" name="role" defaultValue={user.role} disabled={user.isSelf}>
              <RoleOptions />
            </NativeSelect>
          </Field>
          <Field label="Estado" name="active">
            <NativeSelect id="active" name="active" defaultValue={user.active ? 'activo' : 'inactivo'} disabled={user.isSelf}>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </NativeSelect>
          </Field>
        </div>
        {user.isSelf && (
          <>
            <input type="hidden" name="role" value={user.role} />
            <input type="hidden" name="active" value="activo" />
            <p className="text-xs text-muted-foreground">No puedes cambiar tu propio rol ni desactivarte.</p>
          </>
        )}
      </FormDialog>

      <FormDialog
        trigger={
          <Button variant="ghost" size="sm">
            <KeyRound /> Contraseña
          </Button>
        }
        title="Restablecer contraseña"
        description={`${user.name} deberá cambiarla al entrar y se cerrarán sus sesiones abiertas.`}
        action={resetPasswordAction}
        submitLabel="Restablecer"
      >
        <input type="hidden" name="id" value={user.id} />
        <Field label="Contraseña temporal" name="password" hint="Mínimo 4 caracteres.">
          <Input id="password" name="password" type="text" autoComplete="off" required minLength={4} maxLength={128} />
        </Field>
      </FormDialog>
    </div>
  );
}

export const userColumns: ColumnDef<UserTableRow>[] = [
  {
    accessorKey: 'name',
    header: 'Nombre',
    meta: { label: 'Nombre' },
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatar className="size-8 shrink-0">
          {row.original.avatarUrl && (
            <AvatarImage
              src={row.original.avatarUrl}
              alt={row.original.name}
              className="object-cover"
            />
          )}
          <AvatarFallback className="text-xs font-medium">
            {initials(row.original.name)}
          </AvatarFallback>
        </Avatar>
        <span className="font-medium">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Correo',
    meta: { label: 'Correo', className: 'hidden md:table-cell' },
  },
  {
    id: 'role',
    header: 'Rol',
    meta: { label: 'Rol' },
    accessorFn: (user) => (isRole(user.role) ? ROLE_LABELS[user.role] : user.role),
    cell: ({ getValue }) => <Badge variant="secondary">{String(getValue())}</Badge>,
  },
  {
    id: 'status',
    header: 'Estado',
    meta: { label: 'Estado' },
    accessorFn: (user) => (user.active ? 'Activo' : 'Inactivo'),
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-1">
        {row.original.active ? <ToneBadge tone="green">Activo</ToneBadge> : <ToneBadge tone="gray">Inactivo</ToneBadge>}
        {row.original.locked && <ToneBadge tone="red">Bloqueado</ToneBadge>}
        {row.original.mustChangePassword && <ToneBadge tone="amber">Contraseña temporal</ToneBadge>}
      </div>
    ),
  },
  {
    accessorKey: 'lastLoginAt',
    header: 'Último acceso',
    meta: { label: 'Último acceso', className: 'hidden lg:table-cell' },
    cell: ({ row }) => formatDateTime(row.original.lastLoginAt),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <UserActions user={row.original} />,
  },
];