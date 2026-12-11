'use client';

import { motion } from 'motion/react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { cn } from '@/lib/cn';
import { SectionHeading } from './section-heading';
import { InView } from './in-view';

/** Illustrative conversation (static script, clearly a demo — the live AI ships in Phase 4). */
export function AiDemo() {
  const { t } = useI18n();
  const a = t.landing.ai;
  return (
    <section id="ai" className="scroll-mt-24 px-5 py-20 sm:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
        <InView className="text-center lg:text-left">
          <div className="lg:[&>div]:mx-0 lg:[&>div]:text-left">
            <SectionHeading eyebrow={t.landing.nav.ai} title={a.title} subtitle={a.subtitle} />
          </div>
          <ul className="mx-auto mt-8 max-w-md space-y-3 text-left lg:mx-0">
            {a.points.map((p) => (
              <li key={p} className="flex items-center gap-3 font-medium">
                <CheckCircle2 className="size-5 shrink-0 text-brand" />
                {p}
              </li>
            ))}
          </ul>
        </InView>

        <InView delay={0.1}>
          <div className="glass relative overflow-hidden rounded-[1.75rem] p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-violet/25 blur-3xl" aria-hidden />
            <div className="relative mb-5 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-gradient text-white">
                <Sparkles className="size-5" />
              </span>
              <div>
                <p className="font-semibold">IELTS GO AI</p>
                <p className="flex items-center gap-1.5 text-xs text-success">
                  <span className="size-1.5 rounded-full bg-success" /> online
                </p>
              </div>
            </div>
            <div className="relative space-y-3">
              {a.chat.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.55, duration: 0.4 }}
                  className={cn(
                    'max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                    m.role === 'student' ? 'ml-auto rounded-br-md bg-brand-gradient text-white' : 'rounded-bl-md bg-surface-solid text-ink ring-1 ring-line',
                  )}
                >
                  {m.text}
                </motion.div>
              ))}
            </div>
          </div>
        </InView>
      </div>
    </section>
  );
}
