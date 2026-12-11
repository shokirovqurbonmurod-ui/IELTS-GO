import { BookOpen, BookMarked, Bot, ClipboardCheck, Flame, GraduationCap, Medal, Mic, PenLine, Swords, Trophy } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { InView } from './in-view';
import { SectionHeading } from './section-heading';

const FEATURE_ICONS = [BookOpen, Bot, Mic, PenLine, BookMarked, ClipboardCheck];
const FEATURE_TINTS = ['text-brand', 'text-violet', 'text-pink-500', 'text-success', 'text-warning', 'text-sky-500'];

/** Bento grid of the six product pillars. */
export function Features({ t }: { t: Dictionary }) {
  const f = t.landing.features;
  return (
    <section id="features" className="scroll-mt-24 px-5 py-20 sm:py-28">
      <InView>
        <SectionHeading eyebrow="IELTS GO" title={f.title} subtitle={f.subtitle} />
      </InView>
      <div className="mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {f.items.map((item, i) => {
          const Icon = FEATURE_ICONS[i] ?? BookOpen;
          const wide = i === 0 || i === 1;
          return (
            <InView key={item.title} delay={i * 0.05} className={wide ? 'lg:col-span-1' : ''}>
              <article className="glass group h-full rounded-[1.5rem] p-6 transition-transform duration-300 hover:-translate-y-1">
                <span className={`grid size-12 place-items-center rounded-2xl bg-surface-muted ${FEATURE_TINTS[i]}`}>
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.text}</p>
              </article>
            </InView>
          );
        })}
      </div>
    </section>
  );
}

/** A1 → C1 path, with the IELTS track as the destination card. */
export function Roadmap({ t }: { t: Dictionary }) {
  const r = t.landing.roadmap;
  return (
    <section id="roadmap" className="scroll-mt-24 px-5 py-20 sm:py-28">
      <InView>
        <SectionHeading eyebrow="CEFR" title={r.title} subtitle={r.subtitle} />
      </InView>
      <ol className="relative mx-auto mt-14 grid max-w-6xl gap-4 md:grid-cols-5">
        {r.levels.map((l, i) => (
          <InView key={l.code} delay={i * 0.07}>
            <li className="glass relative h-full rounded-[1.5rem] p-5">
              <span
                className="grid size-14 place-items-center rounded-2xl font-display text-xl font-extrabold text-white shadow-[0_10px_30px_-12px_var(--brand)]"
                style={{ background: `linear-gradient(135deg, color-mix(in oklab, var(--brand) ${100 - i * 15}%, var(--violet)), var(--violet))` }}
              >
                {l.code}
              </span>
              <p className="mt-4 font-display font-bold">{l.name}</p>
              <p className="mt-1 text-xs font-medium text-brand-ink">{l.books}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{l.goal}</p>
            </li>
          </InView>
        ))}
      </ol>
      <InView delay={0.1}>
        <div className="mx-auto mt-4 flex max-w-6xl flex-col items-start gap-4 rounded-[1.5rem] bg-brand-gradient p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
            <GraduationCap className="size-7" />
          </span>
          <div>
            <p className="font-display text-xl font-bold">{r.ielts}</p>
            <p className="mt-1 text-white/85">{r.ieltsText}</p>
          </div>
        </div>
      </InView>
    </section>
  );
}

const GAME_ICONS = [Flame, Trophy, Swords, Medal];
const GAME_TINTS = ['from-orange-400 to-rose-500', 'from-amber-300 to-yellow-500', 'from-sky-400 to-indigo-500', 'from-emerald-400 to-teal-500'];

export function Gamification({ t }: { t: Dictionary }) {
  const g = t.landing.game;
  return (
    <section className="px-5 py-20 sm:py-28">
      <InView>
        <SectionHeading eyebrow="XP · Streak · League" title={g.title} subtitle={g.subtitle} />
      </InView>
      <div className="mx-auto mt-14 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {g.items.map((item, i) => {
          const Icon = GAME_ICONS[i] ?? Flame;
          return (
            <InView key={item.title} delay={i * 0.06}>
              <article className="glass h-full rounded-[1.5rem] p-6 text-center">
                <span className={`mx-auto grid size-16 place-items-center rounded-[1.25rem] bg-gradient-to-br text-white shadow-lg ${GAME_TINTS[i]}`}>
                  <Icon className="size-8" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">{item.text}</p>
              </article>
            </InView>
          );
        })}
      </div>
    </section>
  );
}

export function Faq({ t }: { t: Dictionary }) {
  const f = t.landing.faq;
  return (
    <section id="faq" className="scroll-mt-24 px-5 py-20 sm:py-28">
      <InView>
        <SectionHeading title={f.title} />
      </InView>
      <div className="mx-auto mt-12 max-w-3xl space-y-3">
        {f.items.map((item) => (
          <details key={item.q} className="glass group rounded-2xl px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {item.q}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-ink-soft transition-transform group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
