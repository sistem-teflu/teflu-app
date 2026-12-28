'use client';

import * as React from 'react';
import { Lock, Shield, User } from 'lucide-react';
import { NativeSelect } from '@/components/forms/native-select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  PERMISSION_GROUPS,
  ROLE_LABELS,
  ROLES,
  type Permission,
  type Role,
} from '@/lib/auth/permissions';
import {
  setUserPermissionAction,
  toggleRolePermissionAction,
} from '../controller/actions';
import type { UserPermissionEffect } from '../model/repository';

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface PermissionsManagerProps {
  initialRolePermissions: Record<string, Permission[]>;
  initialUserOverrides: Record<string, Record<string, 'allow' | 'deny'>>;
  users: UserItem[];
}

export function PermissionsManager({
  initialRolePermissions,
  initialUserOverrides,
  users,
}: PermissionsManagerProps) {
  const [tab, setTab] = React.useState<'roles' | 'users'>('roles');
  const [selectedRole, setSelectedRole] = React.useState<Role>('supervisor');
  const [selectedUserId, setSelectedUserId] = React.useState<string>(users[0]?.id ?? '');
  const [roleMap, setRoleMap] = React.useState(initialRolePermissions);
  const [userMap, setUserMap] = React.useState(initialUserOverrides);
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const selectedUser = users.find((u) => u.id === selectedUserId);

  const hasRolePerm = (role: string, perm: Permission) =>
    role === 'admin' || (roleMap[role] ?? []).includes(perm);

  const handleRoleToggle = async (permission: Permission, enabled: boolean) => {
    if (selectedRole === 'admin') return;
    setError(null);
    setSavingKey(`role:${selectedRole}:${permission}`);

    setRoleMap((prev) => {
      const current = new Set(prev[selectedRole] ?? []);
      if (enabled) current.add(permission);
      else current.delete(permission);
      return { ...prev, [selectedRole]: Array.from(current) };
    });

    try {
      await toggleRolePermissionAction({ role: selectedRole, permission, enabled });
    } catch {
      setError('No se pudo guardar el permiso. Recarga la página e inténtalo de nuevo.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleUserOverride = async (permission: Permission, effect: UserPermissionEffect) => {
    if (!selectedUserId) return;
    setError(null);
    setSavingKey(`user:${selectedUserId}:${permission}`);

    setUserMap((prev) => {
      const copy = { ...(prev[selectedUserId] ?? {}) };
      if (effect === 'inherit') delete copy[permission];
      else copy[permission] = effect;
      return { ...prev, [selectedUserId]: copy };
    });

    try {
      await setUserPermissionAction({ userId: selectedUserId, permission, effect });
    } catch {
      setError('No se pudo guardar el permiso individual.');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b pb-3">
        <button
          type="button"
          onClick={() => setTab('roles')}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === 'roles' ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
          }`}
        >
          <Shield className="h-4 w-4" /> Por rol
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === 'users' ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
          }`}
        >
          <User className="h-4 w-4" /> Por usuario
        </button>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
      )}

      {tab === 'roles' ? (
        <div className="space-y-4">
          <div className="max-w-sm">
            <label htmlFor="role-select" className="mb-1.5 block text-sm font-medium">
              Selecciona un rol
            </label>
            <NativeSelect
              id="role-select"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as Role)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </NativeSelect>
          </div>

          {selectedRole === 'admin' && (
            <p className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 shrink-0" />
              El rol Administrador tiene todos los permisos activos de forma permanente para evitar bloqueos.
            </p>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {PERMISSION_GROUPS.map((group) => (
              <Card key={group.module}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{group.module}</CardTitle>
                  <CardDescription>{group.description}</CardDescription>
                </CardHeader>
                <CardContent className="divide-y">
                  {group.items.map((item) => {
                    const checked = hasRolePerm(selectedRole, item.key);
                    const disabled = selectedRole === 'admin' || savingKey === `role:${selectedRole}:${item.key}`;
                    return (
                      <div key={item.key} className="flex items-center justify-between gap-4 py-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          disabled={disabled}
                          onClick={() => handleRoleToggle(item.key, !checked)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                            checked ? 'bg-primary' : 'bg-input'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition-transform ${
                              checked ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-w-md">
            <label htmlFor="user-select" className="mb-1.5 block text-sm font-medium">
              Selecciona un usuario
            </label>
            <NativeSelect
              id="user-select"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {ROLE_LABELS[u.role as Role] ?? u.role}
                </option>
              ))}
            </NativeSelect>
          </div>

          {selectedUser && selectedUser.role === 'admin' && (
            <p className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 shrink-0" />
              Este usuario es Administrador y siempre conserva todos los permisos.
            </p>
          )}

          {selectedUser && (
            <div className="grid gap-4 lg:grid-cols-2">
              {PERMISSION_GROUPS.map((group) => (
                <Card key={group.module}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">{group.module}</CardTitle>
                    <CardDescription>{group.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="divide-y">
                    {group.items.map((item) => {
                      const fromRole = hasRolePerm(selectedUser.role, item.key);
                      const override: UserPermissionEffect = (userMap[selectedUser.id]?.[item.key] as UserPermissionEffect | undefined) ?? 'inherit';
                      const effective = override === 'inherit' ? fromRole : override === 'allow';
                      const disabled =
                        selectedUser.role === 'admin' ||
                        savingKey === `user:${selectedUser.id}:${item.key}`;

                      return (
                        <div key={item.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                          <div className="min-w-0">
                            <p className="text-sm font-medium">
                              {item.label}{' '}
                              <span
                                className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                  effective ? 'bg-green-100 text-green-800' : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {effective ? 'Activo' : 'Sin acceso'}
                              </span>
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Rol: {fromRole ? 'Sí' : 'No'} · {item.description}
                            </p>
                          </div>
                          <NativeSelect
                            aria-label={`Permiso ${item.label}`}
                            value={override}
                            disabled={disabled}
                            onChange={(e) =>
                              handleUserOverride(item.key, e.target.value as UserPermissionEffect)
                            }
                            className="h-8 w-32 text-xs"
                          >
                            <option value="inherit">Heredar</option>
                            <option value="allow">Permitir</option>
                            <option value="deny">Denegar</option>
                          </NativeSelect>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}