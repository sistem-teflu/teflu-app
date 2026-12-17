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

const LABELS: Record<string, string> = {
  dashboard: 'Inicio',
  ordenes: 'Órdenes de ajuste',
  produccion: 'Piezas por componente',
  reportes: 'Reportes',
  ajustadores: 'Ajustadores',
  admin: 'Administración',
  'numeros-de-parte': 'Números de parte',
  usuarios: 'Usuarios',
  catalogos: 'Catálogos',
  perfil: 'Mi perfil',
  'sin-acceso': 'Sin acceso',
};

const NO_LINK = new Set(['/admin', '/reportes']);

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