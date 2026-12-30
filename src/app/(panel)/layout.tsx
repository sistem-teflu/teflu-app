import { AppBreadcrumb } from '@/components/layout/app-breadcrumb';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { visibleModules } from '@/config/modules';
import { logoutAction } from '@/lib/auth/actions';
import { requireUser } from '@/lib/auth/dal';
import { isRole, ROLE_LABELS } from '@/lib/auth/permissions';
import { db } from '@/lib/db';

/**
 * Layout de TODO el panel (estructura del bloque "sidebar-07" de shadcn).
 * Aquí se exige sesión (requireUser) antes de renderizar cualquier página hija y se construye el
 * menú solo con los módulos que el rol puede ver.
 * Nota: los layouts no se re-renderizan en cada navegación, por eso cada página y cada
 * Server Action vuelve a verificar permisos por su cuenta (nunca dependas solo del layout).
 */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser({ allowPasswordChange: true });
  const roleLabel = isRole(user.role) ? ROLE_LABELS[user.role] : user.role;
  const [row] = await db.query<{ avatarUrl: string | null }>(
      'select avatar_url as "avatarUrl" from users where id = $1',
      [user.id],
    );

  return (
    <SidebarProvider>
      <AppSidebar
        modules={visibleModules(user.role, user.permissions)}
        user={{
          name: user.name,
          email: user.email,
          roleLabel,
          avatarUrl: row?.avatarUrl ?? null,
        }}
        logoutAction={logoutAction}
      />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <AppBreadcrumb />
          </div>
        </header>
        <div className="min-w-0 flex-1 p-4 sm:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
