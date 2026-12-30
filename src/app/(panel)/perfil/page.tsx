import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/dal';
import { isRole, ROLE_LABELS } from '@/lib/auth/permissions';
import { db } from '@/lib/db';
import { ProfileView } from '@/modules/profile/views/profile-view';

export const metadata: Metadata = { title: 'Mi perfil' };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ forzar?: string }>;
}) {
  const user = await requireUser({ allowPasswordChange: true });
  const { forzar } = await searchParams;
  const forced = Boolean(forzar) || user.mustChangePassword;

  const [row] = await db.query<{ avatarUrl: string | null }>(
    'select avatar_url as "avatarUrl" from users where id = $1',
    [user.id],
  );

  return (
    <ProfileView
      user={{
        name: user.name,
        email: user.email,
        roleLabel: isRole(user.role) ? ROLE_LABELS[user.role] : user.role,
        avatarUrl: row?.avatarUrl ?? null,
      }}
      forcedPasswordChange={forced}
    />
  );
}