'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

/** Nombre legible de cada segmento de la URL. Agrega aquí las rutas de los módulos nuevos. */
const LABELS: Record<string, string> = {
  dashboard: 'Inicio',
  ordenes: 'Órdenes de ajuste',
  admin: 'Administración',
  usuarios: 'Usuarios',
  catalogos: 'Catálogos',
  auditoria: 'Auditoría',
  perfil: 'Mi perfil',
  'sin-acceso': 'Sin acceso',
};

/** Rutas que existen solo como agrupador (no tienen página): se muestran sin enlace. */
const NO_LINK = new Set(['/admin']);

/** Migas de pan generadas a partir de la URL actual. */
export function AppBreadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  const crumbs = segments.map((segment, index) => ({
    href: `/${segments.slice(0, index + 1).join('/')}`,
    label: LABELS[segment] ?? (/^\d+$/.test(segment) ? `№ ${segment}` : segment),
  }));

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <React.Fragment key={crumb.href}>
              <BreadcrumbItem className={isLast ? undefined : 'hidden md:block'}>
                {isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : NO_LINK.has(crumb.href) ? (
                  <span>{crumb.label}</span>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator className="hidden md:block" />}
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
