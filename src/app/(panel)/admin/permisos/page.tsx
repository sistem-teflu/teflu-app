import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { requirePermission } from '@/lib/auth/dal';
import { listUsers } from '@/modules/admin/model/users';
import {
  getAllRolePermissions,
  getAllUserOverrides,
  listRoles,
} from '@/modules/permissions/model/repository';
import { PermissionsManager } from '@/modules/permissions/views/permissions-manager';

export const metadata: Metadata = { title: 'Permisos' };

export default async function PermissionsPage() {
  await requirePermission(['permissions:manage']);

  const [roles, rolePermissions, userOverrides, users] = await Promise.all([
    listRoles(),
    getAllRolePermissions(),
    getAllUserOverrides(),
    listUsers(),
  ]);

  return (
    <>
      <PageHeader
        title="Permisos"
        description="Crea roles personalizados, activa o desactiva módulos con switches o define excepciones por usuario."
      />
      <PermissionsManager
        initialRoles={roles}
        initialRolePermissions={rolePermissions}
        initialUserOverrides={userOverrides}
        users={users.filter((u) => u.active).map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
        }))}
      />
    </>
  );
}