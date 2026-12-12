import {
  BadgeCheck, BookCheck, BookMarked, CreditCard, Crown, School, UsersRound, BookOpen, Brain, FileCheck2, NotebookPen, ShieldCheck, ClipboardCheck, Gauge, GraduationCap, Headphones, LayoutDashboard, Library,
  MessagesSquare, Mic, PenLine, Route, Settings, Sparkles, Trophy, TrendingUp, Type,
} from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { ADMIN_AREA_PERMISSIONS } from '@/components/admin/admin-nav-config';

type NavKey = keyof Dictionary['nav'];

export interface NavItem {
  href: string;
  label: NavKey;
  icon: typeof LayoutDashboard;
  /** Roadmap phase in which the section ships. Undefined = available now. */
  phase?: number;
  /** Shown only to users holding this permission (the API enforces it too). */
  permission?: string;
  /** Shown to users holding at least one of these permissions. */
  anyPermission?: readonly string[];
}

export interface NavGroup {
  label: NavKey;
  items: NavItem[];
}

/** Single source of truth for the student navigation (sidebar, mobile drawer, routes). */
export const NAV: NavGroup[] = [
  {
    label: 'main',
    items: [
      { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
      { href: '/ai-teacher', label: 'aiTeacher', icon: Sparkles },
    ],
  },
  {
    label: 'learn',
    items: [
      { href: '/learning', label: 'learningPath', icon: Route },
      { href: '/groups', label: 'groups', icon: UsersRound },
      { href: '/community', label: 'community', icon: MessagesSquare },
      { href: '/grammar', label: 'grammar', icon: Type },
      { href: '/vocabulary', label: 'vocabulary', icon: BookMarked },
    ],
  },
  {
    label: 'booksGroup',
    items: [
      { href: '/books/student-books', label: 'studentBooks', icon: Library },
      { href: '/books/workbooks', label: 'workbooks', icon: NotebookPen },
    ],
  },
  {
    label: 'answersGroup',
    items: [
      { href: '/books/student-book-answers', label: 'studentBookAnswers', icon: BookCheck },
      { href: '/books/workbook-answers', label: 'workbookAnswers', icon: FileCheck2 },
    ],
  },
  {
    label: 'practice',
    items: [
      { href: '/reading', label: 'reading', icon: BookOpen, phase: 3 },
      { href: '/listening', label: 'listening', icon: Headphones, phase: 3 },
      { href: '/speaking', label: 'speaking', icon: Mic },
      { href: '/writing', label: 'writing', icon: PenLine },
    ],
  },
  {
    label: 'exams',
    items: [
      { href: '/placement', label: 'placement', icon: Gauge },
      { href: '/exams', label: 'examCenter', icon: ClipboardCheck },
      { href: '/ielts', label: 'ielts', icon: GraduationCap, phase: 5 },
    ],
  },
  {
    label: 'account',
    items: [
      { href: '/progress', label: 'progress', icon: TrendingUp },
      { href: '/achievements', label: 'achievements', icon: Trophy },
      { href: '/league', label: 'league', icon: Crown },
      { href: '/billing', label: 'billing', icon: CreditCard },
      { href: '/settings', label: 'settings', icon: Settings },
    ],
  },
];

NAV.push({
  label: 'teachGroup',
  items: [
    { href: '/mentor', label: 'mentor', icon: School, permission: 'class.manage' },
    { href: '/mentor/reviews', label: 'reviews', icon: BadgeCheck, permission: 'feedback.review' },
  ],
});

NAV.push({
  label: 'adminGroup',
  items: [{ href: '/admin', label: 'adminPanel', icon: ShieldCheck, anyPermission: ADMIN_AREA_PERMISSIONS }],
});

/** Navigation filtered by the user's permissions (empty groups are dropped). */
export function navFor(permissions: readonly string[]): NavGroup[] {
  const allowed = (i: NavItem) => (!i.permission || permissions.includes(i.permission)) && (!i.anyPermission || i.anyPermission.some((p) => permissions.includes(p)));
  return NAV.map((g) => ({ ...g, items: g.items.filter(allowed) })).filter((g) => g.items.length);
}

export const ALL_NAV_ITEMS = NAV.flatMap((g) => g.items);
export const BrainIcon = Brain;
