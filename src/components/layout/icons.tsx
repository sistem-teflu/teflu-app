import { ClipboardList, Database, LayoutDashboard, ShieldCheck, Users, type LucideIcon } from 'lucide-react';
import type { IconName } from '@/config/modules';

/** Traduce el nombre de ícono del registro de módulos al componente real (así la config es serializable). */
export const ICONS: Record<IconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  orders: ClipboardList,
  users: Users,
  catalogs: Database,
  audit: ShieldCheck,
};
