'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gauge, LayoutDashboard, Route, Settings, Sparkles } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import type { Dictionary } from '@/i18n/dictionaries/en';

const TABS: { href: string; label: keyof Dictionary['nav']; icon: typeof Gauge }[] = [
  { href: '/dashboard', label: 'dashboard', icon: LayoutDashboard },
  { href: '/learning', label: 'learningPath', icon: Route },
  { href: '/placement', label: 'placement', icon: Gauge },
  { href: '/ai-teacher', label: 'aiTeacher', icon: Sparkles },
  { href: '/settings', label: 'settings', icon: Settings },
];

/** Bottom tab bar for phones and tablets (the sidebar takes over from lg). */
export function TabBar() {
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <nav
      aria-label={t.nav.main}
      className="glass fixed inset-x-3 bottom-3 z-30 rounded-2xl px-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1 lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-semibold transition-colors',
                  active ? 'text-brand' : 'text-ink-faint hover:text-ink',
                )}
              >
                <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', active && 'bg-brand/12')}>
                  <Icon className="size-[19px]" />
                </span>
                <span className="w-full truncate text-center">{t.nav[label]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
