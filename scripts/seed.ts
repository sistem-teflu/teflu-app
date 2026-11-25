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
  ['turno', '1', 'Primer turno', 1],
  ['turno', '2', 'Segundo turno', 2],
  ['turno', '3', 'Tercer turno', 3],
  ['maquina', 'D-228', 'Máquina D-228 (ejemplo)', 1],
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
