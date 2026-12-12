import {
  Activity, BarChart3, Flag, LayoutGrid, BookOpen, CreditCard, Gauge, KeyRound, Library, ListChecks, Megaphone, MonitorSmartphone, ReceiptText, ScrollText, Server,
  TicketPercent, Trophy, Users,
} from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionaries/en';

type ItemKey = keyof Dictionary['adminx']['items'];
type GroupKey = keyof Dictionary['adminx']['groups'];

export interface AdminNavItem {
  href: string;
  label: ItemKey;
  icon: typeof Users;
  permission: string;
  badge?: 'chatReports';
}

/** Admin area menu. Each item needs one permission; custom roles see exactly what they hold. */
export const ADMIN_NAV: { label: GroupKey; items: AdminNavItem[] }[] = [
  {
    label: 'analytics',
    items: [
      { href: '/admin/executive', label: 'executive', icon: LayoutGrid, permission: 'analytics.view' },
      { href: '/admin', label: 'overview', icon: BarChart3, permission: 'analytics.view' },
      { href: '/admin/analytics/activity', label: 'activity', icon: Activity, permission: 'analytics.view' },
      { href: '/admin/analytics/lessons', label: 'lessons', icon: ListChecks, permission: 'analytics.view' },
      { href: '/admin/analytics/placement', label: 'placement', icon: Gauge, permission: 'analytics.view' },
      { href: '/admin/analytics/gamification', label: 'gamification', icon: Trophy, permission: 'analytics.view' },
    ],
  },
  {
    label: 'people',
    items: [
      { href: '/admin/users', label: 'users', icon: Users, permission: 'user.manage' },
      { href: '/admin/roles', label: 'roles', icon: KeyRound, permission: 'user.manage' },
      { href: '/admin/sessions', label: 'sessions', icon: MonitorSmartphone, permission: 'user.manage' },
      { href: '/admin/chat-reports', label: 'chatReports', icon: Flag, permission: 'user.manage', badge: 'chatReports' },
    ],
  },
  {
    label: 'learning',
    items: [
      { href: '/admin/content', label: 'content', icon: BookOpen, permission: 'content.edit' },
      { href: '/admin/questions', label: 'questions', icon: ListChecks, permission: 'question_bank.manage' },
      { href: '/admin/books', label: 'books', icon: Library, permission: 'book.license.manage' },
    ],
  },
  {
    label: 'finance',
    items: [
      { href: '/admin/payments', label: 'payments', icon: ReceiptText, permission: 'billing.manage' },
      { href: '/admin/subscriptions', label: 'subscriptions', icon: CreditCard, permission: 'billing.manage' },
      { href: '/admin/promo-codes', label: 'promos', icon: TicketPercent, permission: 'billing.manage' },
    ],
  },
  {
    label: 'marketing',
    items: [{ href: '/admin/marketing', label: 'marketing', icon: Megaphone, permission: 'marketing.manage' }],
  },
  {
    label: 'system',
    items: [
      { href: '/admin/system', label: 'system', icon: Server, permission: 'settings.manage' },
      { href: '/admin/audit', label: 'audit', icon: ScrollText, permission: 'audit.view' },
    ],
  },
];

export const ADMIN_AREA_PERMISSIONS = [...new Set(ADMIN_NAV.flatMap((g) => g.items.map((i) => i.permission)))];

export function adminNavFor(permissions: readonly string[]) {
  return ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => permissions.includes(i.permission)) })).filter((g) => g.items.length);
}

