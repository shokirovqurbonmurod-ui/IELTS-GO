'use client';

import { useTransition } from 'react';
import { Languages, Monitor, Moon, Sun } from 'lucide-react';
import { LOCALES, LOCALE_LABELS, type Locale, type ThemePreference } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { setLocaleCookieAction, updatePreferencesAction } from '@/app/actions';
import { cn } from '@/lib/cn';

function applyTheme(theme: ThemePreference) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.cookie = `ea_theme=${theme}; path=/; max-age=31536000; samesite=lax`;
}

/** Cycles light → dark → system. Applies instantly, then persists to the profile. */
export function ThemeToggle({ authenticated = true }: { authenticated?: boolean }) {
  const { t } = useI18n();
  const [, start] = useTransition();
  const current = (): ThemePreference => {
    const m = document.cookie.match(/(?:^|; )ea_theme=([^;]+)/);
    return (m?.[1] as ThemePreference) ?? 'system';
  };
  const next = (th: ThemePreference): ThemePreference => (th === 'light' ? 'dark' : th === 'dark' ? 'system' : 'light');

  return (
    <button
      type="button"
      onClick={() => {
        const theme = next(current());
        applyTheme(theme);
        if (authenticated) start(() => void updatePreferencesAction({ theme }));
      }}
      className="grid size-10 place-items-center rounded-xl text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
      aria-label={`${t.common.theme}: ${t.common.light} / ${t.common.dark} / ${t.common.system}`}
      title={t.common.theme}
    >
      <Sun className="size-[18px] dark:hidden" />
      <Moon className="hidden size-[18px] dark:block" />
    </button>
  );
}

export function LocaleSwitcher({ authenticated = true, className }: { authenticated?: boolean; className?: string }) {
  const { locale, t } = useI18n();
  const [pending, start] = useTransition();

  return (
    <label className={cn('relative inline-flex items-center', className)}>
      <span className="sr-only">{t.common.language}</span>
      <Languages className="pointer-events-none absolute left-3 size-4 text-ink-faint" />
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const value = e.target.value as Locale;
          start(async () => {
            if (authenticated) await updatePreferencesAction({ locale: value });
            else await setLocaleCookieAction(value);
          });
        }}
        className="h-10 appearance-none rounded-xl bg-transparent pl-9 pr-3 text-sm font-medium text-ink-soft hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {LOCALE_LABELS[l]}
          </option>
        ))}
      </select>
    </label>
  );
}

export { Monitor };
