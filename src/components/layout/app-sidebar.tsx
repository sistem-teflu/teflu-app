'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardList } from 'lucide-react';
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
  SidebarRail,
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
  const groups = Array.from(new Set(modules.map((m) => m.group)));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard">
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
                  return (
                    <SidebarMenuItem key={m.key}>
                      <SidebarMenuButton asChild tooltip={m.label} isActive={active}>
                        <Link href={m.href}>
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