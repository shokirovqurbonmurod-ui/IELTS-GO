import Link from 'next/link';
import { X } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getDictionary } from '@/i18n';
import { Logo } from '@/components/ui/misc';
import { LocaleSwitcher, ThemeToggle } from '@/components/shell/preferences-controls';

/** Distraction-free private layout for onboarding and tests (no sidebar). */
export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const { t } = await getDictionary();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-4 sm:px-6 print:hidden">
        <Link href="/dashboard" aria-label="IELTS GO" className="mr-auto">
          <Logo className="[&_img]:h-9" />
        </Link>
        <div className="hidden sm:block">
          <LocaleSwitcher />
        </div>
        <ThemeToggle />
        <Link
          href="/dashboard"
          aria-label={t.nav.dashboard}
          className="grid size-10 place-items-center rounded-xl text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <X className="size-5" />
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-2 sm:px-6">
        {children}
      </main>
    </div>
  );
}
