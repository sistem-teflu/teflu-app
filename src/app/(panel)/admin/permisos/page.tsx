import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { requirePermission } from '@/lib/auth/dal';
import { listUsers } from '@/modules/admin/model/users';
import { getAllRolePermissions, getAllUserOverrides } from '@/modules/permissions/model/repository';
import { PermissionsManager } from '@/modules/permissions/views/permissions-manager';

export const metadata: Metadata = { title: 'Permisos' };

export default async function PermissionsPage() {
  await requirePermission(['permissions:manage']);

  const [rolePermissions, userOverrides, users] = await Promise.all([
    getAllRolePermissions(),
    getAllUserOverrides(),
    listUsers(),
  ]);

  return (
    <>
      <PageHeader
        title="Permisos"
        description="Activa o desactiva módulos y acciones por rol o define excepciones individuales por usuario."
      />
      <PermissionsManager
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