import { Bell } from 'lucide-react';
import type { SessionUser } from '@/lib/session';
import type { Dictionary } from '@/i18n';
import { MobileNav } from './sidebar';
import { LocaleSwitcher, ThemeToggle } from './preferences-controls';

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
}

export function Topbar({ user, t }: { user: SessionUser; t: Dictionary }) {
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-6 flex items-center gap-2 px-4 pb-3 pt-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:pt-3 lg:backdrop-blur-none">
      <MobileNav permissions={user.permissions} />
      <div className="flex-1" />
      <LocaleSwitcher />
      <ThemeToggle />
      <button className="relative grid size-10 place-items-center rounded-xl text-ink-soft hover:bg-surface-muted hover:text-ink" aria-label={t.nav.notifications} title={t.nav.notifications}>
        <Bell className="size-[18px]" />
      </button>
      <div className="ml-1 flex items-center gap-3 rounded-xl py-1 pl-1 pr-1 sm:pr-3">
        <span className="grid size-9 place-items-center rounded-full bg-brand-gradient text-sm font-semibold text-white" aria-hidden>
          {initials(user.fullName)}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-ink">{user.fullName}</span>
          <span className="block text-xs text-ink-faint">{user.email}</span>
        </span>
      </div>
    </header>
  );
}
