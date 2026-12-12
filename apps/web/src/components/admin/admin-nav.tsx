'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { adminNavFor } from './admin-nav-config';

export function AdminNav({ permissions }: { permissions: string[] }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const groups = adminNavFor(permissions);
  const active = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label={t.nav.adminPanel} data-testid="admin-nav" className="lg:sticky lg:top-4 lg:w-56 lg:shrink-0">
      {/* Mobile: one horizontal strip. Desktop: grouped column. */}
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 lg:mx-0 lg:block lg:space-y-4 lg:overflow-visible lg:px-0">
        {groups.map((g) => (
          <div key={g.label} className="contents lg:block">
            <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint lg:block">{t.adminx.groups[g.label]}</p>
            {g.items.map((i) => {
              const Icon = i.icon;
              const on = i.href === active;
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition-colors',
                    on ? 'bg-brand/10 font-semibold text-brand' : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  {t.adminx.items[i.label]}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
