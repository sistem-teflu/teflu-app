import { ROLES, ROLE_LABELS } from '@/lib/auth/permissions';

/** <option> de cada rol para los <select> de usuarios (se usa al crear y al editar). */
export function RoleOptions() {
  return (
    <>
      {ROLES.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </>
  );
}
