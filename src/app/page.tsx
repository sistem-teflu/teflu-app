import { redirect } from 'next/navigation';

/** La raíz no tiene contenido: manda al panel (el DAL redirige al login si no hay sesión). */
export default function Home() {
  redirect('/dashboard');
}
