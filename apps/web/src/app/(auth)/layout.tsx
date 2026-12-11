import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { getDictionary } from '@/i18n';
import { Logo } from '@/components/ui/misc';
import { LocaleSwitcher, ThemeToggle } from '@/components/shell/preferences-controls';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getDictionary();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-brand-gradient p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-24 top-1/3 size-96 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <Link href="/" className="relative w-fit [&_span]:!text-white">
          <Logo />
        </Link>
        <div className="relative mt-auto max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">A1 → C1 · IELTS · CEFR</p>
          <h2 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight">{t.auth.sideTitle}</h2>
          <ul className="mt-8 space-y-3">
            {t.auth.sidePoints.map((p) => (
              <li key={p} className="flex items-center gap-3 text-white/90">
                <CheckCircle2 className="size-5 shrink-0" />
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-12 font-display text-lg font-semibold text-white/85">“{t.meta.tagline}”</p>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:invisible">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitcher authenticated={false} />
            <ThemeToggle authenticated={false} />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
