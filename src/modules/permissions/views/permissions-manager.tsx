'use client';

import * as React from 'react';
import { Lock, Plus, Shield, Trash2, User } from 'lucide-react';
import { NativeSelect } from '@/components/forms/native-select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PERMISSION_GROUPS, type Permission } from '@/lib/auth/permissions';
import {
  createRoleAction,
  deleteRoleAction,
  setUserPermissionAction,
  toggleRolePermissionAction,
} from '../controller/actions';
import type { RoleRecord, UserPermissionEffect } from '../model/repository';

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface PermissionsManagerProps {
  initialRoles: RoleRecord[];
  initialRolePermissions: Record<string, Permission[]>;
  initialUserOverrides: Record<string, Record<string, 'allow' | 'deny'>>;
  users: UserItem[];
}

function slugifyRoleCode(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export function PermissionsManager({
  initialRoles,
  initialRolePermissions,
  initialUserOverrides,
  users,
}: PermissionsManagerProps) {
  const [tab, setTab] = React.useState<'roles' | 'users'>('roles');
  const [roles, setRoles] = React.useState<RoleRecord[]>(initialRoles);
  const [selectedRole, setSelectedRole] = React.useState<string>(
    initialRoles.find((r) => r.code !== 'admin')?.code ?? initialRoles[0]?.code ?? 'admin',
  );
  const [selectedUserId, setSelectedUserId] = React.useState<string>(users[0]?.id ?? '');
  const [roleMap, setRoleMap] = React.useState(initialRolePermissions);
  const [userMap, setUserMap] = React.useState(initialUserOverrides);
  const [savingKey, setSavingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Estado del formulario para crear rol
  const [showCreate, setShowCreate] = React.useState(false);
  const [newLabel, setNewLabel] = React.useState('');
  const [newCode, setNewCode] = React.useState('');
  const [newDescription, setNewDescription] = React.useState('');
  const [creating, setCreating] = React.useState(false);

  const selectedRoleObj = roles.find((r) => r.code === selectedRole);
  const selectedUser = users.find((u) => u.id === selectedUserId);
  const roleLabelByCode = React.useMemo(
    () => Object.fromEntries(roles.map((r) => [r.code, r.label])),
    [roles],
  );

  const hasRolePerm = (role: string, perm: Permission) =>
    role === 'admin' || (roleMap[role] ?? []).includes(perm);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = newCode || slugifyRoleCode(newLabel);
    if (!newLabel.trim() || !code) {
      setError('Escribe un nombre válido para el rol.');
      return;
    }

    setCreating(true);
    try {
      await createRoleAction({
        label: newLabel.trim(),
        code,
        description: newDescription.trim() || undefined,
      });
      const created: RoleRecord = {
        code,
        label: newLabel.trim(),
        description: newDescription.trim() || null,
        isSystem: false,
        userCount: 0,
      };
      setRoles((prev) => [...prev, created]);
      setRoleMap((prev) => ({ ...prev, [code]: [] }));
      setSelectedRole(code);
      setNewLabel('');
      setNewCode('');
      setNewDescription('');
      setShowCreate(false);
    } catch (err) {
      setError((err as Error).message || 'No se pudo crear el rol.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!selectedRoleObj || selectedRoleObj.isSystem) return;
    setError(null);
    try {
      await deleteRoleAction(selectedRoleObj.code);
      const remaining = roles.filter((r) => r.code !== selectedRoleObj.code);
      setRoles(remaining);
      setSelectedRole(remaining.find((r) => r.code !== 'admin')?.code ?? remaining[0]?.code ?? 'admin');
    } catch (err) {
      setError((err as Error).message || 'No se pudo eliminar el rol.');
    }
  };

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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex flex-wrap gap-2">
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

        {tab === 'roles' && (
          <Button type="button" size="sm" onClick={() => setShowCreate((v) => !v)}>
            <Plus className="h-4 w-4" /> {showCreate ? 'Cancelar' : 'Nuevo rol'}
          </Button>
        )}
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
      )}

      {tab === 'roles' && showCreate && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Crear nuevo rol</CardTitle>
            <CardDescription>Después de crearlo podrás activar o desactivar sus permisos abajo.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateRole} className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="new-role-label" className="mb-1 block text-xs font-medium">
                  Nombre visible
                </label>
                <Input
                  id="new-role-label"
                  placeholder="Ej. Calidad"
                  value={newLabel}
                  onChange={(e) => {
                    setNewLabel(e.target.value);
                    setNewCode(slugifyRoleCode(e.target.value));
                  }}
                  required
                  maxLength={60}
                />
              </div>
              <div>
                <label htmlFor="new-role-code" className="mb-1 block text-xs font-medium">
                  Código interno
                </label>
                <Input
                  id="new-role-code"
                  placeholder="ej. calidad"
                  value={newCode}
                  onChange={(e) => setNewCode(slugifyRoleCode(e.target.value))}
                  required
                  maxLength={40}
                />
              </div>
              <div>
                <label htmlFor="new-role-desc" className="mb-1 block text-xs font-medium">
                  Descripción (opcional)
                </label>
                <Input
                  id="new-role-desc"
                  placeholder="Breve descripción del rol"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  maxLength={160}
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" disabled={creating}>
                  {creating ? 'Creando…' : 'Crear rol'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'roles' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-full max-w-sm">
              <label htmlFor="role-select" className="mb-1.5 block text-sm font-medium">
                Selecciona un rol
              </label>
              <NativeSelect
                id="role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label} ({r.code})
                  </option>
                ))}
              </NativeSelect>
            </div>

            {selectedRoleObj && !selectedRoleObj.isSystem && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                disabled={selectedRoleObj.userCount > 0}
                title={
                  selectedRoleObj.userCount > 0
                    ? `Tiene ${selectedRoleObj.userCount} usuario(s) asignado(s)`
                    : 'Eliminar rol personalizado'
                }
                onClick={handleDeleteRole}
              >
                <Trash2 className="h-4 w-4" /> Eliminar rol
              </Button>
            )}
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
                  {u.name} — {roleLabelByCode[u.role] ?? u.role}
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
                      const override: UserPermissionEffect =
                        (userMap[selectedUser.id]?.[item.key] as UserPermissionEffect | undefined) ?? 'inherit';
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