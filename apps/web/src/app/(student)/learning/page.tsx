import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Clock, Compass, CreditCard, Lock, Trophy } from 'lucide-react';
import { CEFR_LEVELS, type LearningPathResponse, type PathUnit } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary, type Dictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { LinkButton } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { LessonIcon } from '@/components/learning/lesson-icon';

export const metadata: Metadata = { title: 'Learning path' };

export default async function LearningPage() {
  const [{ t }, path] = await Promise.all([getDictionary(), apiFetch<LearningPathResponse>('/learning/path')]);
  const l = t.learning;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{l.title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-soft">{l.subtitle}</p>

      {path.currentLevel ? (
        <p className="mt-4">
          <Badge tone="brand">{fmt(l.yourLevel, { level: path.currentLevel })}</Badge>
        </p>
      ) : (
        <Card className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Compass className="size-6 shrink-0 text-brand" aria-hidden />
          <p className="flex-1 text-sm text-ink-soft">{l.noLevel}</p>
          <LinkButton href="/placement" size="sm">
            {l.takePlacement}
          </LinkButton>
        </Card>
      )}

      <div className="mt-8 space-y-10">
        {CEFR_LEVELS.map((level) => {
          const courses = path.courses.filter((c) => c.level === level);
          return (
            <section key={level} aria-labelledby={`level-${level}`}>
              <div className="mb-4 flex items-center gap-3">
                <span
                  className={cn(
                    'grid size-11 place-items-center rounded-xl font-display text-base font-bold',
                    courses.length ? 'bg-brand-gradient text-white' : 'bg-surface-muted text-ink-faint',
                  )}
                >
                  {level}
                </span>
                <h2 id={`level-${level}`} className="font-display text-lg font-semibold">
                  {courses.length === 1 ? courses[0]!.title : level}
                </h2>
                {courses.some((c) => c.completed) && <Trophy className="size-5 text-warning" aria-label={l.completed} />}
              </div>

              {!courses.length ? (
                <p className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-sm text-ink-faint">{l.inPreparation}</p>
              ) : (
                courses.map((course) => (
                  <div key={course.id} className="mb-6 space-y-4">
                    {courses.length > 1 && <h3 className="font-display text-base font-semibold text-ink-soft">{course.title}</h3>}
                    {course.locked && (
                      <p className="flex items-center gap-2 text-sm text-ink-faint">
                        <Lock className="size-4" aria-hidden /> {l.levelLocked}
                      </p>
                    )}
                    {course.units.map((unit) => (
                      <UnitCard key={unit.id} unit={unit} t={t} />
                    ))}
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function UnitCard({ unit, t }: { unit: PathUnit; t: Dictionary }) {
  const l = t.learning;
  const done = unit.lessons.filter((x) => x.completed).length;
  const total = unit.lessons.length;
  const progressLabel = fmt(l.unitProgress, { done, total });
  return (
    <Card className={cn((unit.locked || unit.requiresPlan) && 'opacity-80')} data-testid="unit-card">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand">{fmt(l.unit, { n: unit.number })}</p>
          <h3 className="mt-1 font-display text-lg font-semibold">{unit.title}</h3>
          {unit.description && <p className="mt-1 text-sm text-ink-soft">{unit.description}</p>}
        </div>
        {unit.passed ? (
          <Badge tone="success">
            <CheckCircle2 className="size-3.5" aria-hidden /> {l.unitPassed}
          </Badge>
        ) : unit.requiresPlan ? (
          <Link href="/billing" data-testid="requires-plan">
            <Badge tone="brand">
              <CreditCard className="size-3.5" aria-hidden /> {t.billing.requiresPlan}
            </Badge>
          </Link>
        ) : unit.locked ? (
          <Badge>
            <Lock className="size-3.5" aria-hidden /> {l.locked}
          </Badge>
        ) : null}
      </header>

      <div className="mt-4 flex items-center gap-3">
        <ProgressBar value={total ? (done / total) * 100 : 0} className="max-w-xs" label={progressLabel} />
        <span className="text-xs font-semibold tabular-nums text-ink-soft">{progressLabel}</span>
      </div>
      <p className="mt-3 text-xs text-ink-faint">
        {unit.requiresPlan ? (
          <>
            {t.billing.requiresPlanText}{' '}
            <Link href="/billing" className="font-semibold text-brand hover:underline">
              {t.billing.seePlans}
            </Link>
          </>
        ) : unit.locked ? (
          l.unitLocked
        ) : (
          fmt(l.passMark, { n: unit.passScore })
        )}
      </p>

      <ol className="mt-4 divide-y divide-line">
        {unit.lessons.map((lesson, i) => {
          const body = (
            <>
              <span
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-lg',
                  lesson.completed ? 'bg-success/12 text-success' : lesson.locked ? 'bg-surface-muted text-ink-faint' : 'bg-brand/12 text-brand',
                )}
              >
                {lesson.completed ? <CheckCircle2 className="size-4" aria-hidden /> : <LessonIcon type={lesson.type} className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                  {i + 1}. {l.types[lesson.type]}
                </span>
                <span className="block truncate text-sm font-medium text-ink">{lesson.title}</span>
              </span>
              <span className="hidden shrink-0 items-center gap-1 text-xs text-ink-faint sm:flex">
                <Clock className="size-3.5" aria-hidden /> {fmt(l.minutes, { n: lesson.estimatedMinutes })}
              </span>
              {lesson.completed && lesson.score !== null ? (
                <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-success">{lesson.score}%</span>
              ) : lesson.locked ? (
                <Lock className="size-4 shrink-0 text-ink-faint" aria-label={l.locked} />
              ) : (
                <span className="shrink-0 text-xs font-semibold text-brand">{l.start}</span>
              )}
            </>
          );
          return (
            <li key={lesson.id}>
              {lesson.locked ? (
                <div className="flex items-center gap-3 py-3" aria-disabled>
                  {body}
                </div>
              ) : (
                <Link href={`/lesson/${lesson.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-surface-muted">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
