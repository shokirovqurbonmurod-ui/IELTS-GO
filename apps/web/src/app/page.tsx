import { ArrowRight, BookOpenCheck, GraduationCap, Sparkles } from 'lucide-react';
import { getDictionary } from '@/i18n';
import { Logo } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';
import { LocaleSwitcher, ThemeToggle } from '@/components/shell/preferences-controls';

const ICONS = [BookOpenCheck, Sparkles, GraduationCap];

export default async function Home() {
  const { t } = await getDictionary();
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8">
      <header className="flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-1">
          <LocaleSwitcher authenticated={false} className="hidden sm:inline-flex" />
          <ThemeToggle authenticated={false} />
          <LinkButton href="/login" variant="ghost" size="sm">
            {t.landing.login}
          </LinkButton>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <span className="glass rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink-soft">A1 · A2 · B1 · B2 · C1</span>
        <h1 className="mt-6 max-w-4xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
          <span className="text-gradient">{t.meta.tagline}</span>
        </h1>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <LinkButton href="/register" size="lg" icon={<ArrowRight className="size-4" />}>
            {t.landing.cta}
          </LinkButton>
          <LinkButton href="/login" variant="secondary" size="lg">
            {t.landing.login}
          </LinkButton>
        </div>
        <ul className="mt-16 grid w-full max-w-4xl gap-4 sm:grid-cols-3">
          {t.landing.pillars.map((p, i) => {
            const Icon = ICONS[i] ?? Sparkles;
            return (
              <li key={p} className="glass flex items-center gap-3 rounded-2xl p-5 text-left">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white">
                  <Icon className="size-5" />
                </span>
                <span className="font-medium">{p}</span>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
