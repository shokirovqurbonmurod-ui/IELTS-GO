'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, Printer, Sparkles } from 'lucide-react';
import type { BookExercise, BookQuestion, CourseBookSection, CourseBookView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Button, LinkButton } from '@/components/ui/button';
import { LessonBlockView } from '@/components/learning/lesson-blocks';
import { CourseCover } from './course-cover';

const LETTERS = 'abcdefgh';

function Question({ q }: { q: BookQuestion }) {
  const { t } = useI18n();
  const tfng = t.learning.player.tfng as Record<string, string>;
  const gap = <span className="mx-1 inline-block w-28 border-b border-dashed border-ink-faint align-baseline" />;
  return (
    <li className="flex gap-3 break-inside-avoid py-1.5" data-testid="book-question">
      <span className="w-6 shrink-0 text-right font-semibold tabular-nums text-brand">{q.n}.</span>
      <div className="min-w-0 flex-1">
        {q.type === 'GAP_FILL' && q.prompt.includes('___') ? (
          <p>
            {q.prompt.split(/_{3,}/).map((part, i, all) => (
              <span key={i}>
                {part}
                {i < all.length - 1 && gap}
              </span>
            ))}
          </p>
        ) : (
          <p className="whitespace-pre-line">{q.prompt}</p>
        )}
        {q.type === 'GAP_FILL' && !q.prompt.includes('___') && <p>{gap}</p>}
        {q.options && (
          <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-ink-soft">
            {q.options.map((o, i) => (
              <span key={o}>
                <b className="text-ink">{q.type === 'TRUE_FALSE_NOT_GIVEN' ? '○' : `${LETTERS[i]})`}</b> {q.type === 'TRUE_FALSE_NOT_GIVEN' ? (tfng[o] ?? o) : o}
              </span>
            ))}
          </p>
        )}
        {q.tokens && (
          <>
            <p className="mt-1 flex flex-wrap gap-1.5">
              {q.tokens.map((w, i) => (
                <span key={i} className="rounded-md border border-line px-2 py-0.5 text-sm">
                  {w}
                </span>
              ))}
            </p>
            <p className="mt-2 border-b border-dashed border-ink-faint" />
          </>
        )}
        {(q.type === 'OPEN_WRITING' || q.type === 'SPEAKING_RESPONSE') && (
          <div className="mt-2 space-y-4" aria-hidden>
            {Array.from({ length: q.type === 'OPEN_WRITING' ? 4 : 1 }, (_, i) => (
              <div key={i} className="border-b border-dashed border-ink-faint" />
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

function Exercise({ ex, label }: { ex: BookExercise; label: string }) {
  return (
    <section className="mt-6 break-inside-avoid-page rounded-2xl border border-line p-5" data-testid="book-exercise">
      <h4 className="flex items-baseline gap-2 font-display font-semibold">
        <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-bold text-white">{label}</span> {ex.title}
      </h4>
      {ex.instructions && <p className="mt-1 text-sm italic text-ink-soft">{ex.instructions}</p>}
      <ol className="mt-3 text-[15px]">
        {ex.questions.map((q) => (
          <Question key={q.n} q={q} />
        ))}
      </ol>
    </section>
  );
}

function Section({ s, unit, i }: { s: CourseBookSection; unit: number; i: number }) {
  const { t } = useI18n();
  const b = t.books.course;
  const label = `${unit}.${i + 1}`;
  switch (s.type) {
    case 'lesson':
      return (
        <section className="mt-10 first:mt-6" data-testid="book-lesson">
          <h3 className="flex items-baseline gap-3 border-b-2 border-brand/30 pb-2 font-display text-xl font-bold">
            <span className="text-brand tabular-nums">{label}</span> {s.title}
          </h3>
          {s.objective && <p className="mt-2 text-sm text-ink-soft">{s.objective}</p>}
          <div className="mt-4 space-y-5">
            {s.blocks.map((block, k) => (
              <LessonBlockView key={k} block={block} />
            ))}
          </div>
          {s.exercises.map((ex, k) => (
            <Exercise key={k} ex={ex} label={`${label}${LETTERS[k]}`} />
          ))}
        </section>
      );
    case 'translate':
      return (
        <section className="mt-6 break-inside-avoid-page rounded-2xl border border-line p-5" data-testid="book-translate">
          <h4 className="flex items-baseline gap-2 font-display font-semibold">
            <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-bold text-white">{label}</span> {s.title}
          </h4>
          <table className="mt-3 w-full text-[15px]">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-faint">
              <tr>
                <th className="w-8 py-1" />
                <th className="py-1">{b.uzbek}</th>
                <th className="hidden py-1 sm:table-cell">{b.russian}</th>
                <th className="py-1">{b.english}</th>
              </tr>
            </thead>
            <tbody>
              {s.words.map((w) => (
                <tr key={w.n} className="border-t border-line">
                  <td className="py-2 font-semibold tabular-nums text-brand">{w.n}.</td>
                  <td className="py-2">
                    {w.uz} {w.pos && <span className="text-xs text-ink-faint">({w.pos})</span>}
                  </td>
                  <td className="hidden py-2 text-ink-soft sm:table-cell">{w.ru}</td>
                  <td className="py-2">
                    <span className="block w-full max-w-40 border-b border-dashed border-ink-faint">&nbsp;</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );
    case 'exercise':
      return <Exercise ex={s.exercise} label={label} />;
    case 'answers':
      return (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {s.groups.map((g, k) => (
            <section key={k} className="break-inside-avoid rounded-2xl border border-line p-4" data-testid="book-answers">
              <h4 className="font-display text-sm font-semibold">
                <span className="text-brand">
                  {unit}.{k + 1}
                </span>{' '}
                {g.title}
              </h4>
              <ol className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-sm">
                {g.answers.map((a) => (
                  <li key={a.n} className="flex gap-2">
                    <span className="w-5 shrink-0 text-right font-semibold tabular-nums text-ink-faint">{a.n}.</span>
                    {a.answer ? <b className="font-semibold">{a.answer}</b> : <i className="text-ink-soft">{b.varies}</i>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      );
  }
}

export function CourseBook({ book }: { book: CourseBookView }) {
  const { t } = useI18n();
  const b = t.books.course;
  const kind = b.kinds[book.shelf];
  return (
    <article className="pb-10" data-testid="course-book">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <LinkButton href={`/books/${book.shelf}`} variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
          {t.books.reader.back}
        </LinkButton>
        <Button variant="secondary" size="sm" className="ml-auto" icon={<Printer className="size-4" aria-hidden />} onClick={() => window.print()}>
          {b.print}
        </Button>
      </div>

      {/* Cover + contents */}
      <div className="glass grid gap-8 rounded-3xl border border-line p-6 sm:grid-cols-[220px_1fr] sm:p-8 print:border-0 print:shadow-none">
        <CourseCover level={book.level} title={book.title} kind={kind} className="mx-auto w-48 sm:w-full" />
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
            <Sparkles className="size-3.5" aria-hidden /> {t.books.original}
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{book.title}</h1>
          <p className="text-lg font-medium text-ink-soft">{kind}</p>
          {book.description && <p className="mt-2 text-sm text-ink-soft">{book.description}</p>}
          <h2 className="mt-6 text-xs font-semibold uppercase tracking-widest text-ink-faint">{b.contents}</h2>
          <ol className="mt-2 divide-y divide-line" data-testid="book-contents">
            {book.units.map((u) => (
              <li key={u.number}>
                <a href={`#unit-${u.number}`} className="flex items-center gap-3 py-2 text-sm hover:text-brand">
                  <span className="grid size-7 place-items-center rounded-lg bg-surface-muted text-xs font-bold tabular-nums">{u.number}</span>
                  <span className="flex-1 font-medium">{u.title}</span>
                  {u.locked && <Lock className="size-3.5 text-ink-faint" aria-label={b.locked} />}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-ink-faint">{b.copyright}</p>
        </div>
      </div>

      {book.units.map((u) => (
        <section
          key={u.number}
          id={`unit-${u.number}`}
          data-testid="book-unit"
          data-locked={u.locked ?? undefined}
          className="mt-8 scroll-mt-4 break-before-page rounded-3xl border border-line bg-surface-solid p-6 shadow-sm sm:p-10 print:border-0 print:p-0 print:shadow-none"
        >
          <header className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-violet-500 font-display text-2xl font-black text-white">{u.number}</span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">{fmt(b.unit, { n: u.number })}</p>
              <h2 className="font-display text-2xl font-bold tracking-tight">{u.title}</h2>
              {u.description && <p className="text-sm text-ink-soft">{u.description}</p>}
            </div>
          </header>
          {u.locked ? (
            <div className={cn('mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-dashed border-line-strong p-5')}>
              <Lock className="size-6 text-ink-faint" aria-hidden />
              <p className="flex-1 text-sm text-ink-soft">{u.locked === 'plan' ? b.lockedPlan : b.lockedProgress}</p>
              {u.locked === 'plan' ? (
                <LinkButton href="/billing" size="sm">
                  {b.plans}
                </LinkButton>
              ) : (
                <LinkButton href="/learning" size="sm" variant="secondary">
                  {b.toLessons}
                </LinkButton>
              )}
            </div>
          ) : (
            u.sections.map((s, i) => <Section key={i} s={s} unit={u.number} i={i} />)
          )}
        </section>
      ))}
      <p className="mt-6 text-center text-xs text-ink-faint">
        © IELTS GO · {b.copyright} · <Link href="/books/student-books" className="underline print:hidden">{t.nav.studentBooks}</Link>
      </p>
    </article>
  );
}
