import {
  BookMarked, BookOpen, Brain, ClipboardCheck, Gauge, GraduationCap, Headphones, LayoutDashboard, Library,
  Mic, PenLine, Route, Settings, Sparkles, Trophy, TrendingUp, Type,
} from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionaries/en';

type NavKey = keyof Dictionary['nav'];

export interface NavItem {
  href: string;
  label: NavKey;
  icon: typeof LayoutDashboard;
  /** Roadmap phase in which the section ships. Undefined = available now. */
  phase?: number;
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
      { href: '/ai-teacher', label: 'aiTeacher', icon: Sparkles, phase: 4 },
    ],
  },
  {
    label: 'learn',
    items: [
      { href: '/learning', label: 'learningPath', icon: Route, phase: 2 },
      { href: '/books', label: 'books', icon: Library, phase: 2 },
      { href: '/grammar', label: 'grammar', icon: Type, phase: 2 },
      { href: '/vocabulary', label: 'vocabulary', icon: BookMarked, phase: 2 },
    ],
  },
  {
    label: 'practice',
    items: [
      { href: '/reading', label: 'reading', icon: BookOpen, phase: 3 },
      { href: '/listening', label: 'listening', icon: Headphones, phase: 3 },
      { href: '/speaking', label: 'speaking', icon: Mic, phase: 3 },
      { href: '/writing', label: 'writing', icon: PenLine, phase: 3 },
    ],
  },
  {
    label: 'exams',
    items: [
      { href: '/placement', label: 'placement', icon: Gauge },
      { href: '/exams', label: 'examCenter', icon: ClipboardCheck, phase: 5 },
      { href: '/ielts', label: 'ielts', icon: GraduationCap, phase: 5 },
    ],
  },
  {
    label: 'account',
    items: [
      { href: '/progress', label: 'progress', icon: TrendingUp, phase: 6 },
      { href: '/achievements', label: 'achievements', icon: Trophy, phase: 6 },
      { href: '/settings', label: 'settings', icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV.flatMap((g) => g.items);
export const BrainIcon = Brain;
