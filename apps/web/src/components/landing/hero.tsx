'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { ArrowRight, CheckCircle2, PlayCircle, Sparkles } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { LinkButton } from '@/components/ui/button';

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const { t } = useI18n();
  const h = t.landing.hero;
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const rotate = useTransform(scrollYProgress, [0, 1], [14, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1.02]);

  return (
    <section ref={ref} className="relative overflow-hidden px-5 pb-16 pt-32 sm:pt-40">
      {/* ambient light */}
      <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-[38rem] w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--bg-accent-1),transparent)] blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -right-40 top-64 -z-10 size-[32rem] rounded-full bg-[radial-gradient(closest-side,var(--bg-accent-2),transparent)] blur-2xl" aria-hidden />

      <div className="mx-auto max-w-4xl text-center">
        <motion.span
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-ink-soft sm:text-sm"
        >
          <Sparkles className="size-4 text-violet" />
          {h.badge}
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.05, ease }}
          className="mt-7 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-7xl"
        >
          {h.title1}
          <br />
          <span className="text-gradient">{h.title2}</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease }}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg"
        >
          {h.subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25, ease }}
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <LinkButton href="/register" size="lg" className="w-full sm:w-auto" icon={<ArrowRight className="size-4" />}>
            {h.cta}
          </LinkButton>
          <LinkButton href="#features" variant="secondary" size="lg" className="w-full sm:w-auto" icon={<PlayCircle className="size-4" />}>
            {h.secondary}
          </LinkButton>
        </motion.div>
        <p className="mt-4 text-xs text-ink-faint sm:text-sm">{h.note}</p>

        <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-x-6 gap-y-2">
          {h.facts.map((f) => (
            <li key={f} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft">
              <CheckCircle2 className="size-4 text-brand" />
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Real product screenshot in a glass frame, tilting flat as you scroll */}
      <div className="mx-auto mt-16 max-w-6xl [perspective:1600px]">
        <motion.div
          style={{ rotateX: rotate, scale }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease }}
          className="glass rounded-[1.75rem] p-2 shadow-[0_40px_120px_-40px_var(--brand)] sm:p-3"
        >
          <div className="flex items-center gap-1.5 px-3 pb-2 pt-1" aria-hidden>
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/dashboard-light.webp" alt="IELTS GO dashboard" width={1600} height={992} className="w-full rounded-[1.25rem] dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/dashboard-dark.webp" alt="IELTS GO dashboard" width={1600} height={992} className="hidden w-full rounded-[1.25rem] dark:block" />
        </motion.div>
      </div>
    </section>
  );
}
