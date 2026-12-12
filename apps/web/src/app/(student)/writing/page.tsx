import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock, Info, PenLine, Sparkles } from 'lucide-react';
import { KIND_LOOK } from '@/components/writing/kinds';
import { CEFR_LEVELS, WRITING_KINDS, writingQuerySchema, type AiStatus, type WritingSubmissionView, type WritingTaskView } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Badge, EmptyState } from '@/components/ui/misc';
import { AiStatusBar } from '@/components/ai/ai-status';

export const metadata: Metadata = { title: 'Writing studio' };


export default async function WritingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const parsed = writingQuerySchema.safeParse({ level: sp.level || undefined, kind: sp.kind || undefined });
  const q = parsed.success ? parsed.data : {};
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  const [{ t }, tasks, history, status] = await Promise.all([
    getDictionary(),
    apiFetch<WritingTaskView[]>(`/writing/tasks${qs ? `?${qs}` : ''}`),
    apiFetch<WritingSubmissionView[]>('/writing/submissions'),
    apiFetch<AiStatus>('/ai/status'),
  ]);
  const w = t.writing;
  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(Object.entries({ ...q, ...patch }).filter(([, v]) => v) as [string, string][]).toString();
    return `/writing${next ? `?${next}` : ''}`;
  };
  const chip = (active: boolean) => cn('rounded-full border px-3.5 py-1.5 text-sm font-medium', active ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft hover:text-ink');

  return (
    <div className="mx-auto max-w-6xl">
      <section className="glass relative overflow-hidden rounded-3xl border border-line p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-violet-500/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/4 size-60 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400">
              <PenLine className="size-3.5" aria-hidden /> {w.badge}
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{w.title}</h1>
            <p className="mt-1 text-sm text-ink-soft">{w.subtitle}</p>
          </div>
          <AiStatusBar status={status} t={t} />
        </div>
        <ol className="relative mt-6 grid gap-3 sm:grid-cols-4">
          {w.steps.map((step, i) => (
            <li key={step} className="flex items-center gap-3 rounded-2xl border border-line bg-surface/60 px-3 py-2.5 text-sm">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-violet-600 text-xs font-bold text-white">{i + 1}</span> {step}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href={href({ kind: undefined })} aria-current={!q.kind ? 'page' : undefined} className={chip(!q.kind)}>
          {w.all}
        </Link>
        {WRITING_KINDS.map((k) => (
          <Link key={k} href={href({ kind: k })} aria-current={q.kind === k ? 'page' : undefined} className={chip(q.kind === k)}>
            {w.kinds[k]}
          </Link>
        ))}
        <span className="mx-1 h-5 w-px bg-line" aria-hidden />
        {[undefined, ...CEFR_LEVELS].map((l) => (
          <Link
            key={l ?? 'all'}
            href={href({ level: l })}
            aria-current={q.level === l ? 'page' : undefined}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', q.level === l ? 'bg-ink text-surface' : 'bg-surface-muted text-ink-soft hover:text-ink')}
          >
            {l ?? w.allLevels}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        {tasks.length === 0 ? (
          <EmptyState icon={<PenLine className="size-6" />} title={w.empty} />
        ) : (
          <ul className="grid content-start gap-4 sm:grid-cols-2">
            {tasks.map((task) => {
              const { tone, icon: Icon } = KIND_LOOK[task.kind];
              return (
                <li key={task.id}>
                  <Link
                    href={`/write/${task.id}`}
                    data-testid="writing-task"
                    data-title={task.title}
                    className="glass group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line p-5 transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
                  >
                    <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-br', tone)} />
                    <div className="relative flex flex-wrap items-center gap-1.5">
                      <Icon className="size-4 text-ink-soft" aria-hidden />
                      <Badge tone="brand">{task.level}</Badge>
                      <Badge>{w.kinds[task.kind]}</Badge>
                      {task.best != null && (
                        <Badge tone="success">
                          <Sparkles className="size-3" aria-hidden /> {task.best}
                        </Badge>
                      )}
                    </div>
                    <h2 className="relative mt-3 font-display text-lg font-semibold">{task.title}</h2>
                    <p className="relative mt-1 line-clamp-2 text-sm text-ink-soft">{task.prompt}</p>
                    <p className="relative mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs text-ink-soft">
                      <span>{fmt(w.minWords, { n: task.minWords })}</span>
                      {task.timeLimitMin && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden /> {fmt(w.minutes, { n: task.timeLimitMin })}
                        </span>
                      )}
                      {task.attempts > 0 && <span>{fmt(w.attempts, { n: task.attempts })}</span>}
                      <span className="ml-auto inline-flex items-center gap-1 font-semibold text-brand">
                        {w.go} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <aside className="glass h-fit rounded-3xl border border-line p-5">
          <h2 className="font-display font-semibold">{w.recent}</h2>
          {history.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">{w.noRecent}</p>
          ) : (
            <ul className="mt-3 space-y-2" data-testid="writing-history">
              {history.slice(0, 8).map((h) => (
                <li key={h.id}>
                  <Link href={`/writing/${h.id}`} className="block rounded-xl border border-line px-3 py-2 text-sm hover:border-brand/40">
                    <p className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{h.taskTitle}</span>
                      {(h.score != null || h.feedback?.cefr) && <Badge tone={h.review ? 'success' : 'brand'}>{h.score ?? h.feedback?.cefr}</Badge>}
                    </p>
                    <p className="text-xs text-ink-faint">
                      {tashkentDateTime(h.submittedAt)} · {fmt(w.wordsN, { n: h.wordCount })}
                      {h.review && ` · ${w.reviewed}`}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 flex gap-2 text-xs text-ink-faint">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {w.privacy}
          </p>
        </aside>
      </div>
    </div>
  );
}
