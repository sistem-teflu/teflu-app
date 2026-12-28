import {
  BarChart3,
  Boxes,
  ClipboardList,
  Database,
  Layers,
  LayoutDashboard,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { IconName } from '@/config/modules';

export const ICONS: Record<IconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  orders: ClipboardList,
  production: Boxes,
  reports: BarChart3,
  partNumbers: Layers,
  users: Users,
  catalogs: Database,
  permissions: ShieldCheck,
};