// Datos iniciales. Uso:  npm run db:seed
//  - Crea el primer administrador (SEED_ADMIN_*) si todavía no existe ningún usuario.
//  - Inserta catálogos de ejemplo (procesos, turnos y una máquina). Edítalos desde Admin → Catálogos.
// Es seguro ejecutarlo varias veces.

import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import { hashPassword, passwordSchema } from '../src/lib/auth/password';

neonConfig.webSocketConstructor = ws;

/** Catálogos de ejemplo. [tipo, código, descripción, orden] */
const CATALOGS: Array<[string, string, string, number]> = [
  ['proceso', 'Doblado', 'Doblado', 1],
  ['proceso', 'Corte Laser', 'Laser', 2],
  ['proceso', 'Bewo', 'Bewo', 3],
  ['proceso', 'Barrenado', 'Barrenado', 4],

  ['turno', '1', 'Dia', 1],
  ['turno', '2', 'Tarde', 2],
  ['turno', '3', 'Noche', 3],
  ['maquina', 'BEWO', 'Maquina BEWO', 1],
  ['maquina', 'CL-001', 'Maquina CL-001', 2],
  ['maquina', 'CL-003', 'Maquina CL-003', 3],
  ['maquina', 'CL-004', 'Maquina CL-004', 4],
  ['maquina', 'CL-005', 'Maquina CL-005', 5],
  ['maquina', 'CL-007', 'Maquina CL-007', 6],
  ['maquina', 'CL-009', 'Maquina CL-009', 7],
  ['maquina', 'CL-010', 'Maquina CL-010', 8],
  ['maquina', 'D-228', 'Maquina D-228', 9],
  ['maquina', 'D-229', 'Maquina D-229', 10],
  ['maquina', 'D-232', 'Maquina D-232', 11],
  ['maquina', 'D-233', 'Maquina D-233', 12],
  ['maquina', 'D-236', 'Maquina D-236', 13],
  ['maquina', 'CM-007', 'Maquina CM-007', 14],

];

/** Punto de entrada del script. */
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL.');
  const pool = new Pool({ connectionString: url });

  try {
    for (const [type, code, label, sort] of CATALOGS) {
      await pool.query(
        'insert into catalogs (type, code, label, sort) values ($1, $2, $3, $4) on conflict (type, code) do nothing',
        [type, code, label, sort],
      );
    }
    console.log('✓ Catálogos de ejemplo listos.');

    const { rows } = await pool.query('select count(*)::int as n from users');
    if (rows[0].n > 0) {
      console.log('· Ya existen usuarios; no se crea administrador.');
      return;
    }

    const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const name = process.env.SEED_ADMIN_NAME?.trim() || 'Administrador';
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!email || !password) throw new Error('Define SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD en .env.local.');
    const check = passwordSchema.safeParse(password);
    if (!check.success) {
      // No se imprime la contraseña, solo su longitud y las reglas que incumple.
      throw new Error(
        `SEED_ADMIN_PASSWORD no es válida (la app leyó ${password.length} caracteres): ` +
          `${check.error.issues.map((i) => i.message).join(' ')}\n` +
          'Revisa .env.local: usa comillas dobles ("...") y evita que la contraseña contenga # o $ sin comillas, ' +
          'porque se interpretan como comentario/variable y la cortan.',
      );
    }

    // El primer admin debe cambiar su contraseña en el primer inicio de sesión.
    await pool.query(
      `insert into users (email, name, password_hash, role, must_change_password)
        values ($1, $2, $3, 'admin', true)`,
      [email, name, await hashPassword(password)],
    );
    console.log(`✓ Administrador creado: ${email} (deberá cambiar su contraseña al entrar).`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
