import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import { COMPANY } from '@/config/company';
import './globals.css';

export const metadata: Metadata = {
  title: { default: `${COMPANY.appName} · ${COMPANY.name}`, template: `%s · ${COMPANY.appName}` },
  description: 'Gestión de órdenes de trabajo de ajuste de máquinas.',
  robots: { index: false, follow: false }, // aplicación interna: que no la indexen los buscadores
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

/** Layout raíz: solo define el HTML base y los estilos globales. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <body>
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}