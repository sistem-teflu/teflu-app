'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, ClipboardList } from 'lucide-react';
import { COMPANY } from '@/config/company';
import type { AppModule } from '@/config/modules';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { ICONS } from './icons';
import { NavUser, type NavUserData } from './nav-user';

interface AppSidebarProps {
  modules: AppModule[];
  user: NavUserData;
  logoutAction: () => Promise<void>;
}

export function AppSidebar({ modules, user, logoutAction }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const groups = Array.from(new Set(modules.map((m) => m.group)));

  const [openMenus, setOpenMenus] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const m of modules) {
      if (m.children?.length && (pathname === m.href || pathname.startsWith(`${m.href}/`))) {
        initial[m.key] = true;
      }
    }
    return initial;
  });

  // Cierra el menú móvil automáticamente cada vez que cambia la ruta
  React.useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const toggleMenu = (key: string) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard" onClick={closeMobile}>
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <ClipboardList className="size-4" aria-hidden />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{COMPANY.name}</span>
                  <span className="truncate text-xs">{COMPANY.appName}</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group}>
            <SidebarGroupLabel>{group}</SidebarGroupLabel>
            <SidebarMenu>
              {modules
                .filter((m) => m.group === group)
                .map((m) => {
                  const Icon = ICONS[m.icon];
                  const active = pathname === m.href || pathname.startsWith(`${m.href}/`);

                  if (m.children && m.children.length > 0) {
                    const isOpen = !!openMenus[m.key];
                    return (
                      <SidebarMenuItem key={m.key}>
                        <SidebarMenuButton
                          tooltip={m.label}
                          isActive={active}
                          onClick={() => toggleMenu(m.key)}
                          aria-expanded={isOpen}
                        >
                          <Icon aria-hidden />
                          <span>{m.label}</span>
                          <ChevronRight
                            className={`ml-auto size-4 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                            aria-hidden
                          />
                        </SidebarMenuButton>
                        {isOpen && (
                          <SidebarMenuSub>
                            {m.children.map((child) => {
                              const childActive =
                                pathname === child.href || pathname.startsWith(`${child.href}/`);
                              return (
                                <SidebarMenuSubItem key={child.key}>
                                  <SidebarMenuSubButton asChild isActive={childActive}>
                                    <Link href={child.href} onClick={closeMobile}>
                                      <span>{child.label}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              );
                            })}
                          </SidebarMenuSub>
                        )}
                      </SidebarMenuItem>
                    );
                  }

                  return (
                    <SidebarMenuItem key={m.key}>
                      <SidebarMenuButton asChild tooltip={m.label} isActive={active}>
                        <Link href={m.href} onClick={closeMobile}>
                          <Icon aria-hidden />
                          <span>{m.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} logoutAction={logoutAction} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}