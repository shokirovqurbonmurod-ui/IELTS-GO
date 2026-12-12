'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react';
import type { NavBadges } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Logo } from '@/components/ui/misc';
import { logoutAction, navBadgesAction } from '@/app/actions';
import { ALL_NAV_ITEMS, groupText, itemText, navFor, type BadgeKey, type NavGroup } from './nav-config';

/* ---------- Which groups are closed: remembered per browser ---------- */

const STORE_KEY = 'ielts-go:nav-closed';
const STORE_EVENT = 'ielts-go:nav-closed';

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(STORE_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(STORE_EVENT, cb);
  };
}
const readClosed = () => {
  try {
    return localStorage.getItem(STORE_KEY) ?? '';
  } catch {
    return '';
  }
};
function writeClosed(ids: string[]) {
  try {
    localStorage.setItem(STORE_KEY, ids.join(','));
  } catch {
    /* private mode: the choice just isn't remembered */
  }
  window.dispatchEvent(new Event(STORE_EVENT));
}
function useClosedGroups() {
  const raw = useSyncExternalStore(subscribe, readClosed, () => '');
  return useMemo(() => new Set(raw.split(',').filter(Boolean)), [raw]);
}

const noopSubscribe = () => () => {};

/* ---------- Counters next to items ---------- */

function useBadges() {
  const pathname = usePathname();
  const [badges, setBadges] = useState<NavBadges | null>(null);
  useEffect(() => {
    let alive = true;
    navBadgesAction().then((b) => alive && b && setBadges(b));
    return () => {
      alive = false;
    };
  }, [pathname]);
  return badges;
}

const ROLE_ORDER = ['SUPER_ADMIN', 'ADMIN', 'FINANCE', 'MARKETING', 'CONTENT_MANAGER', 'CURATOR', 'TEACHER', 'MENTOR', 'STUDENT'] as const;

function RoleChip({ roles }: { roles: string[] }) {
  const { t } = useI18n();
  const role = ROLE_ORDER.find((r) => roles.includes(r));
  if (!role) return null;
  const staff = role !== 'STUDENT';
  return (
    <span
      data-testid="role-chip"
      className={cn(
        'mx-auto flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
        staff ? 'bg-brand/12 text-brand' : 'bg-surface-muted text-ink-soft',
      )}
    >
      {staff && <ShieldCheck className="size-3.5" aria-hidden />}
      {t.admin.roles.names[role]}
    </span>
  );
}

function normalize(s: string) {
  return s.toLocaleLowerCase().replace(/[ʻʼ‘’`']/g, '').trim();
}

function NavList({ onNavigate, permissions, autoFocusSearch }: { onNavigate?: () => void; permissions: string[]; autoFocusSearch?: boolean }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const closed = useClosedGroups();
  const badges = useBadges();
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);

  // The most specific matching item wins (so /admin is not highlighted on /admin/users).
  const activeHref = ALL_NAV_ITEMS.map((i) => i.href)
    .filter((h) => pathname === h || pathname.startsWith(`${h}/`))
    .sort((a, b) => b.length - a.length)[0];

  const groups = navFor(permissions);
  const q = normalize(query);
  const shown: NavGroup[] = q
    ? groups
        .map((g) => {
          const groupHit = normalize(groupText(t, g.label)).includes(q);
          return { ...g, items: g.items.filter((i) => groupHit || normalize(itemText(t, i.label)).includes(q) || i.href.includes(q)) };
        })
        .filter((g) => g.items.length)
    : groups;
  const firstHit = shown[0]?.items[0];
  const firstAdmin = shown.find((g) => g.admin)?.id;

  // "/" focuses the search from anywhere, unless the user is typing somewhere else.
  useEffect(() => {
    if (!autoFocusSearch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [autoFocusSearch]);

  const toggle = (id: string) => {
    const next = new Set(closed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    writeClosed([...next]);
  };
  const allClosed = groups.every((g) => closed.has(g.id));
  const badgeOf = (k?: BadgeKey) => (k && badges ? badges[k] : 0);
  const badgeLabel = (k: BadgeKey, n: number) =>
    fmt(k === 'notifications' ? t.nav.badgeNotifications : k === 'vocabDue' ? t.nav.badgeDue : k === 'notebookDue' ? t.nav.badgeNotebook : k === 'chatUnread' ? t.nav.badgeChat : k === 'chatReports' ? t.nav.badgeReports : t.nav.badgeReviews, { n });

  return (
    <>
      <div className="px-3 pb-3">
        <label className="group relative flex items-center">
          <Search className="pointer-events-none absolute left-3 size-4 text-ink-faint" aria-hidden />
          <span className="sr-only">{t.nav.searchModules}</span>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setQuery('');
                input.current?.blur();
              } else if (e.key === 'Enter' && firstHit) {
                e.preventDefault();
                setQuery('');
                router.push(firstHit.href);
                onNavigate?.();
              }
            }}
            placeholder={t.nav.searchModules}
            title={t.nav.searchShortcut}
            data-testid="nav-search"
            className="h-10 w-full rounded-xl border border-line bg-surface-muted/70 pl-9 pr-9 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand/50 focus:bg-surface-solid focus:ring-2 focus:ring-brand/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} className="absolute right-2 grid size-6 place-items-center rounded-md text-ink-faint hover:text-ink" aria-label={t.nav.closeMenu}>
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 hidden rounded-md border border-line bg-surface-solid px-1.5 text-[11px] font-semibold text-ink-faint lg:block">/</kbd>
          )}
        </label>
      </div>

      <nav aria-label={t.nav.main} className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-4" data-testid="sidebar-nav">
        {shown.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-ink-faint" data-testid="nav-empty">
            {t.nav.noResults}
          </p>
        )}
        {shown.map((group) => {
          const hasActive = group.items.some((i) => i.href === activeHref);
          // While searching every group is open; the group holding the current page never hides it.
          const open = !!q || hasActive || !closed.has(group.id);
          const label = groupText(t, group.label);
          const groupCount = group.items.reduce((n, i) => n + badgeOf(i.badge), 0);
          const heading = group.id === firstAdmin;
          return (
            <div key={group.id} data-testid={`nav-group-${group.id}`} data-open={open} className={cn(group.admin && 'admin-nav-group')}>
              {heading && (
                <div className="mx-3 mb-1 mt-4 flex items-center gap-2 border-t border-line pt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-brand">
                  <ShieldCheck className="size-3.5" aria-hidden />
                  {t.nav.adminArea}
                </div>
              )}
              <button
                type="button"
                onClick={() => toggle(group.id)}
                aria-expanded={open}
                aria-label={fmt(t.nav.toggleGroup, { group: label })}
                disabled={!!q}
                data-testid="nav-group-toggle"
                className="flex w-full items-center gap-2 rounded-lg px-3 pb-1 pt-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint transition-colors hover:text-ink-soft disabled:cursor-default"
              >
                <span className="flex-1 truncate">{label}</span>
                {!open && groupCount > 0 && <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">{groupCount}</span>}
                {!q && <ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden />}
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.ul
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-0.5 overflow-hidden"
                  >
                    {group.items.map((item) => {
                      const active = item.href === activeHref;
                      const Icon = item.icon;
                      const n = badgeOf(item.badge);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => {
                              setQuery('');
                              onNavigate?.();
                            }}
                            aria-current={active ? 'page' : undefined}
                            data-testid="nav-item"
                            className={cn(
                              'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                              active ? 'text-white' : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
                            )}
                          >
                            {active && (
                              <motion.span
                                layoutId={onNavigate ? 'nav-active-mobile' : 'nav-active'}
                                className="absolute inset-0 rounded-xl bg-brand-gradient shadow-[0_8px_20px_-10px_var(--brand)]"
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                              />
                            )}
                            <Icon className={cn('relative size-[18px] shrink-0', active ? 'text-white' : 'text-ink-faint group-hover:text-ink-soft')} aria-hidden />
                            <span className="relative flex-1 truncate font-medium">{itemText(t, item.label)}</span>
                            {n > 0 && item.badge && (
                              <span
                                className={cn('relative min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5', active ? 'bg-white/25 text-white' : 'bg-danger text-white')}
                                title={badgeLabel(item.badge, n)}
                                data-testid={`nav-badge-${item.badge}`}
                              >
                                {n > 99 ? '99+' : n}
                              </span>
                            )}
                            {item.phase && (
                              <span className="relative rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-ink-faint" title={fmt(t.common.comingIn, { phase: item.phase })}>
                                P{item.phase}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      <div className="flex items-center gap-1 border-t border-line px-3 pb-4 pt-2">
        <form action={logoutAction} className="flex-1">
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-danger">
            <LogOut className="size-[18px]" aria-hidden />
            {t.nav.logout}
          </button>
        </form>
        <button
          type="button"
          onClick={() => writeClosed(allClosed ? [] : groups.map((g) => g.id))}
          className="grid size-9 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-surface-muted hover:text-ink"
          title={allClosed ? t.nav.expandAll : t.nav.collapseAll}
          aria-label={allClosed ? t.nav.expandAll : t.nav.collapseAll}
          data-testid="nav-collapse-all"
        >
          {allClosed ? <ChevronsUpDown className="size-4" /> : <ChevronsDownUp className="size-4" />}
        </button>
      </div>
    </>
  );
}

/** Desktop: fixed glass sidebar. Mobile/tablet: slide-over drawer opened from the top bar. */
export function Sidebar({ permissions, roles }: { permissions: string[]; roles: string[] }) {
  return (
    <aside className="glass fixed inset-y-3 left-3 z-30 hidden w-64 flex-col rounded-[1.5rem] lg:flex" data-testid="sidebar">
      <div className="space-y-3 px-5 pb-3 pt-5">
        <Link href="/dashboard" aria-label="IELTS GO">
          <Logo />
        </Link>
        <RoleChip roles={roles} />
      </div>
      <NavList permissions={permissions} autoFocusSearch />
    </aside>
  );
}

export function MobileNav({ permissions, roles }: { permissions: string[]; roles: string[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false); // links close the drawer via onNavigate
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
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
        data-testid="mobile-menu"
      >
        <Menu className="size-5" />
      </button>
      {/* Portalled to <body>: the top bar's backdrop-filter would otherwise trap these fixed layers inside it. */}
      {mounted &&
        createPortal(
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
                  <div className="space-y-3 px-5 py-5">
                    <div className="flex items-center justify-between">
                      <Logo />
                      <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-lg hover:bg-surface-muted" aria-label={t.nav.closeMenu}>
                        <X className="size-5" />
                      </button>
                    </div>
                    <RoleChip roles={roles} />
                  </div>
                  <NavList permissions={permissions} onNavigate={() => setOpen(false)} />
                </motion.aside>
              </>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
