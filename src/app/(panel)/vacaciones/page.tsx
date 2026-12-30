import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { requireUser } from '@/lib/auth/dal';
import { can } from '@/lib/auth/permissions';
import { listHolidays, listVacationRequests } from '@/modules/vacations/model/repository';
import { HolidaysManager } from '@/modules/vacations/views/holidays-manager';
import { VacationsBoard } from '@/modules/vacations/views/vacations-board';

export const metadata: Metadata = { title: 'Vacaciones' };

export default async function VacationsPage() {
  const me = await requireUser();
  const canReadAll = can(me.role, 'vacations:read', me.permissions);
  const canManageHolidays = can(me.role, 'vacations:manage_holidays', me.permissions);

  const [requests, holidays] = await Promise.all([
    listVacationRequests(canReadAll ? undefined : { userId: me.id }),
    listHolidays(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vacaciones"
        description="Seguimiento, autorizaciones de 4 niveles y edición de solicitudes."
        actions={canManageHolidays ? <HolidaysManager holidays={holidays} /> : undefined}
      />

      <VacationsBoard
        requests={requests}
        permissions={{
          canEdit: can(me.role, 'vacations:edit', me.permissions),
          canApproveBoss: can(me.role, 'vacations:approve_boss', me.permissions),
          canApproveManager: can(me.role, 'vacations:approve_manager', me.permissions),
          canApproveHr: can(me.role, 'vacations:approve_hr', me.permissions),
          canPrint: can(me.role, 'vacations:print', me.permissions),
        }}
      />
    </div>
  );
}