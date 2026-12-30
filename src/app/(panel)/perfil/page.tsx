import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/dal';
import { can, isRole, ROLE_LABELS } from '@/lib/auth/permissions';
import { ProfileView } from '@/modules/profile/views/profile-view';
import { getServiceYears } from '@/modules/vacations/lib/calculator';
import {
  getEmployeeVacationProfile,
  listHolidays,
  listVacationRequests,
} from '@/modules/vacations/model/repository';
import { ProfileVacationsTab } from '@/modules/vacations/views/profile-vacations-tab';

export const metadata: Metadata = { title: 'Mi perfil' };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ forzar?: string }>;
}) {
  const user = await requireUser({ allowPasswordChange: true });
  const { forzar } = await searchParams;
  const forced = Boolean(forzar) || user.mustChangePassword;

  const [vacationProfile, holidayRows, myRequests] = await Promise.all([
    getEmployeeVacationProfile(user.id),
    listHolidays(),
    listVacationRequests({ userId: user.id }),
  ]);

  const holidays = holidayRows.map((h) => h.holidayDate);

  // Días aprobados agrupados por periodo (serviceYear)
  const takenByYear: Record<number, number> = {};
  for (const r of myRequests) {
    if (r.status === 'aprobada') {
      takenByYear[r.serviceYear] = (takenByYear[r.serviceYear] ?? 0) + r.requestedDays;
    }
  }

  const currentServiceYears = vacationProfile?.hireDate
    ? getServiceYears(vacationProfile.hireDate)
    : 0;

  return (
    <div className="space-y-8">
      <ProfileView
        user={{
          name: user.name,
          email: user.email,
          roleLabel: isRole(user.role) ? ROLE_LABELS[user.role] : user.role,
          avatarUrl: vacationProfile?.avatarUrl ?? null,
        }}
        forcedPasswordChange={forced}
      />

      {!forced && vacationProfile && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Vacaciones</h2>
            <p className="text-sm text-muted-foreground">
              Consulta tu saldo disponible, solicita días o imprime tu formato.
            </p>
          </div>
          <ProfileVacationsTab
            profile={vacationProfile}
            currentServiceYears={currentServiceYears}
            takenByYear={takenByYear}
            holidays={holidays}
            requests={myRequests}
            canCreate={can(user.role, 'vacations:create', user.permissions)}
          />
        </section>
      )}
    </div>
  );
}