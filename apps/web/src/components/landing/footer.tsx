import Link from 'next/link';
import { ArrowRight, Send } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { Logo } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';
import { InView } from './in-view';

export function FinalCta({ t }: { t: Dictionary }) {
  const c = t.landing.cta;
  return (
    <section className="px-5 pb-20">
      <InView>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-brand-gradient px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-white/15 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 -right-10 size-80 rounded-full bg-white/10 blur-3xl" aria-hidden />
          <h2 className="relative font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{c.title}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/85 sm:text-lg">{c.text}</p>
          <LinkButton href="/register" size="lg" variant="secondary" className="relative mt-8 !bg-white !text-brand-ink hover:!bg-white/90" icon={<ArrowRight className="size-4" />}>
            {c.button}
          </LinkButton>
        </div>
      </InView>
    </section>
  );
}

export function Footer({ t }: { t: Dictionary }) {
  const f = t.landing.footer;
  const n = t.landing.nav;
  const telegram = process.env.NEXT_PUBLIC_TELEGRAM_URL;
  return (
    <footer className="border-t border-line px-5 py-12">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-ink-soft">{f.tagline}</p>
          {telegram && (
            <a href={telegram} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#229ED9] px-3.5 py-2 text-sm font-semibold text-white">
              <Send className="size-4" /> {f.telegram}
            </a>
          )}
        </div>
        <nav aria-label={f.product}>
          <p className="text-sm font-semibold">{f.product}</p>
          <ul className="mt-3 space-y-2 text-sm text-ink-soft">
            <li><a href="#features" className="hover:text-ink">{n.features}</a></li>
            <li><a href="#roadmap" className="hover:text-ink">{n.roadmap}</a></li>
            <li><a href="#pricing" className="hover:text-ink">{n.pricing}</a></li>
          </ul>
        </nav>
        <nav aria-label={f.support}>
          <p className="text-sm font-semibold">{f.support}</p>
          <ul className="mt-3 space-y-2 text-sm text-ink-soft">
            <li><a href="#faq" className="hover:text-ink">{n.faq}</a></li>
            <li><Link href="/login" className="hover:text-ink">{n.login}</Link></li>
            <li><Link href="/register" className="hover:text-ink">{n.start}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-10 max-w-6xl border-t border-line pt-6 text-xs leading-relaxed text-ink-faint">
        <p>© {new Date().getFullYear()} IELTS GO. {f.rights}</p>
        <p className="mt-2">{f.disclaimer}</p>
      </div>
    </footer>
  );
}
