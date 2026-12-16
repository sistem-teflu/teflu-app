import { ClipboardList, Database, LayoutDashboard, Users, type LucideIcon } from 'lucide-react';
import type { IconName } from '@/config/modules';

export const ICONS: Record<IconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  orders: ClipboardList,
  users: Users,
  catalogs: Database,
};