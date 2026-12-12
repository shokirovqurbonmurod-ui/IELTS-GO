import {
  BadgeCheck, BookCheck, BookMarked, CreditCard, Crown, School, UsersRound, BookOpen, Brain, FileCheck2, NotebookPen, NotebookText, ClipboardCheck, Gauge, GraduationCap, Headphones, LayoutDashboard, Library,
  MessageCircle, MessagesSquare, Mic, PenLine, Route, Settings, Sparkles, Trophy, TrendingUp, Type,
} from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { ADMIN_NAV } from '@/components/admin/admin-nav-config';

type NavKey = keyof Dictionary['nav'];
type AdminItemKey = keyof Dictionary['adminx']['items'];
type AdminGroupKey = keyof Dictionary['adminx']['groups'];

/** A dictionary key: plain keys live in `nav`, `admin:` keys in `adminx.items` / `adminx.groups`. */
export type ItemLabel = NavKey | `admin:${AdminItemKey}`;
export type GroupLabel = NavKey | `admin:${AdminGroupKey}`;

export type BadgeKey = 'notifications' | 'vocabDue' | 'notebookDue' | 'reviews' | 'chatUnread' | 'chatReports';

export interface NavItem {
  href: string;
  label: ItemLabel;
  icon: typeof LayoutDashboard;
  /** Roadmap phase in which the section ships. Undefined = available now. */
  phase?: number;
  /** Shown only to users holding this permission (the API enforces it too). */
  permission?: string;
  /** Shown to users holding at least one of these permissions. */
  anyPermission?: readonly string[];
  /** Counter from GET /notifications/badges shown next to the item. */
  badge?: BadgeKey;
}

export interface NavGroup {
  /** Stable id, used to remember whether the group is open. */
  id: string;
  label: GroupLabel;
  /** Groups of the administration area get a divider and their own heading. */
  admin?: boolean;
  items: NavItem[];
}

/** Single source of truth for the whole navigation (sidebar, mobile drawer, search, routes). */
export const NAV: NavGroup[] = [
  {
    id: 'main',
    label: 'main',
    items: [
      { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
      { href: '/learning', label: 'learningPath', icon: Route },
      { href: '/ai-teacher', label: 'aiTeacher', icon: Sparkles },
      { href: '/chat', label: 'chat', icon: MessageCircle, badge: 'chatUnread' },
    ],
  },
  {
    id: 'practice',
    label: 'practice',
    items: [
      { href: '/reading', label: 'reading', icon: BookOpen },
      { href: '/listening', label: 'listening', icon: Headphones },
      { href: '/speaking', label: 'speaking', icon: Mic },
      { href: '/writing', label: 'writing', icon: PenLine },
    ],
  },
  {
    id: 'language',
    label: 'languageGroup',
    items: [
      { href: '/grammar', label: 'grammar', icon: Type },
      { href: '/vocabulary', label: 'vocabulary', icon: BookMarked, badge: 'vocabDue' },
      { href: '/notebook', label: 'notebook', icon: NotebookText, badge: 'notebookDue' },
    ],
  },
  {
    id: 'exams',
    label: 'exams',
    items: [
      { href: '/placement', label: 'placement', icon: Gauge },
      { href: '/exams', label: 'examCenter', icon: ClipboardCheck },
      { href: '/ielts', label: 'ielts', icon: GraduationCap },
    ],
  },
  {
    id: 'books',
    label: 'booksGroup',
    items: [
      { href: '/books/student-books', label: 'studentBooks', icon: Library },
      { href: '/books/workbooks', label: 'workbooks', icon: NotebookPen },
      { href: '/books/student-book-answers', label: 'studentBookAnswers', icon: BookCheck },
      { href: '/books/workbook-answers', label: 'workbookAnswers', icon: FileCheck2 },
    ],
  },
  {
    id: 'community',
    label: 'communityGroup',
    items: [
      { href: '/groups', label: 'groups', icon: UsersRound },
      { href: '/community', label: 'community', icon: MessagesSquare },
      { href: '/league', label: 'league', icon: Crown },
    ],
  },
  {
    id: 'results',
    label: 'resultsGroup',
    items: [
      { href: '/progress', label: 'progress', icon: TrendingUp },
      { href: '/achievements', label: 'achievements', icon: Trophy },
    ],
  },
  {
    id: 'account',
    label: 'account',
    items: [
      { href: '/billing', label: 'billing', icon: CreditCard },
      { href: '/settings', label: 'settings', icon: Settings },
    ],
  },
  {
    id: 'teach',
    label: 'teachGroup',
    items: [
      { href: '/mentor', label: 'mentor', icon: School, permission: 'class.manage' },
      { href: '/mentor/reviews', label: 'reviews', icon: BadgeCheck, permission: 'feedback.review', badge: 'reviews' },
    ],
  },
  // The administration area lives in the same sidebar: one group per admin section, each item behind its permission.
  ...ADMIN_NAV.map(
    (g): NavGroup => ({
      id: `admin-${g.label}`,
      label: `admin:${g.label}`,
      admin: true,
      items: g.items.map((i) => ({ href: i.href, label: `admin:${i.label}` as const, icon: i.icon, permission: i.permission, badge: i.badge })),
    }),
  ),
];

/** Navigation filtered by the user's permissions (empty groups are dropped). */
export function navFor(permissions: readonly string[]): NavGroup[] {
  const allowed = (i: NavItem) => (!i.permission || permissions.includes(i.permission)) && (!i.anyPermission || i.anyPermission.some((p) => permissions.includes(p)));
  return NAV.map((g) => ({ ...g, items: g.items.filter(allowed) })).filter((g) => g.items.length);
}

export function itemText(t: Dictionary, label: ItemLabel): string {
  return label.startsWith('admin:') ? t.adminx.items[label.slice(6) as AdminItemKey] : t.nav[label as NavKey];
}

export function groupText(t: Dictionary, label: GroupLabel): string {
  return label.startsWith('admin:') ? t.adminx.groups[label.slice(6) as AdminGroupKey] : t.nav[label as NavKey];
}

export const ALL_NAV_ITEMS = NAV.flatMap((g) => g.items);
export const BrainIcon = Brain;
