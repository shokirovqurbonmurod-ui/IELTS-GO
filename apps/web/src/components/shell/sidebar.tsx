'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, Menu, X } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Logo } from '@/components/ui/misc';
import { logoutAction } from '@/app/actions';
import { ALL_NAV_ITEMS, navFor } from './nav-config';

function NavList({ onNavigate, permissions }: { onNavigate?: () => void; permissions: string[] }) {
  const { t } = useI18n();
  const pathname = usePathname();
  // The most specific matching item wins (so /admin is not highlighted on /admin/users).
  const activeHref = ALL_NAV_ITEMS.map((i) => i.href)
    .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
      {navFor(permissions).map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{t.nav[group.label]}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = item.href === activeHref;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                      active ? 'text-ink' : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-xl bg-surface-solid shadow-[var(--shadow-card)] ring-1 ring-line"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <Icon className={cn('relative size-[18px] shrink-0', active ? 'text-brand' : 'text-ink-faint group-hover:text-ink-soft')} />
                    <span className="relative flex-1 truncate font-medium">{t.nav[item.label]}</span>
                    {item.phase && (
                      <span className="relative rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-ink-faint" title={fmt(t.common.comingIn, { phase: item.phase })}>
                        P{item.phase}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function LogoutButton() {
  const { t } = useI18n();
  return (
    <form action={logoutAction} className="px-3 pb-4">
      <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-danger">
        <LogOut className="size-[18px]" />
        {t.nav.logout}
      </button>
    </form>
  );
}

/** Desktop: fixed glass sidebar. Mobile/tablet: slide-over drawer opened from the top bar. */
export function Sidebar({ permissions }: { permissions: string[] }) {
  return (
    <aside className="glass fixed inset-y-3 left-3 z-30 hidden w-64 flex-col rounded-[1.5rem] lg:flex">
      <div className="px-5 pb-5 pt-5">
        <Link href="/dashboard" aria-label="IELTS GO">
          <Logo />
        </Link>
      </div>
      <NavList permissions={permissions} />
      <LogoutButton />
    </aside>
  );
}

export function MobileNav({ permissions }: { permissions: string[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false); // links close the drawer via onNavigate
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted lg:hidden"
        aria-label={t.nav.openMenu}
        aria-expanded={open}
      >
        <Menu className="size-5" />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              className="fixed inset-y-0 left-0 z-50 flex w-[18rem] max-w-[85vw] flex-col bg-surface-solid shadow-2xl lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            >
              <div className="flex items-center justify-between px-5 py-5">
                <Logo />
                <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-lg hover:bg-surface-muted" aria-label={t.nav.closeMenu}>
                  <X className="size-5" />
                </button>
              </div>
              <NavList permissions={permissions} onNavigate={() => setOpen(false)} />
              <LogoutButton />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
