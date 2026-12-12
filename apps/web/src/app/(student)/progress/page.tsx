import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpenCheck, CalendarCheck, Clock, Gauge, Sparkles, Star, Trophy } from 'lucide-react';
import type { ProgressReport } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { tashkentDate } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { ProgressBar } from '@/components/ui/progress';
import { LinkButton } from '@/components/ui/button';
import { Bars } from '@/components/admin/bars';

export const metadata: Metadata = { title: 'Progress' };

export default async function ProgressPage() {
  const [{ t }, p] = await Promise.all([getDictionary(), apiFetch<ProgressReport>('/progress')]);
  const g = t.study.progress;
  const totals = [
    { k: 'xp', n: p.totals.xp, icon: Sparkles, tone: 'text-brand bg-brand/10' },
    { k: 'minutes', n: p.totals.minutes, icon: Clock, tone: 'text-violet bg-violet/10' },
    { k: 'lessons', n: p.totals.lessons, icon: BookOpenCheck, tone: 'text-success bg-success/10' },
    { k: 'studyDays', n: p.totals.studyDays, icon: CalendarCheck, tone: 'text-warning bg-warning/10' },
    { k: 'words', n: p.totals.words, icon: Star, tone: 'text-brand bg-brand/10' },
    { k: 'mastered', n: p.totals.mastered, icon: Trophy, tone: 'text-success bg-success/10' },
  ] as const;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{g.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{g.subtitle}</p>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" data-testid="progress-totals">
        {totals.map(({ k, n, icon: Icon, tone }) => (
          <div key={k} className="glass rounded-2xl border border-line p-4">
            <span className={`grid size-9 place-items-center rounded-xl ${tone}`}>
              <Icon className="size-4" aria-hidden />
            </span>
            <dd className="mt-3 font-display text-2xl font-bold tabular-nums" data-total={k}>{n.toLocaleString('ru-RU')}</dd>
            <dt className="text-xs text-ink-soft">{g.totals[k]}</dt>
          </div>
        ))}
      </dl>

      <Card className="mt-5">
        <CardHeader title={g.activity} />
        <Bars
          testId="activity-chart"
          color="bg-brand-gradient"
          data={p.days.map((d) => ({ label: d.date.slice(8), value: d.xp, title: fmt(g.xpDay, { date: d.date.split('-').reverse().join('.'), n: d.xp, m: d.minutes }) }))}
        />
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={g.skills} subtitle={g.estimate} />
          {p.skills.length ? (
            <ul className="mt-4 space-y-3">
              {p.skills.map((s) => (
                <li key={s.skill}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{(g.skillNames as Record<string, string>)[s.skill] ?? s.skill}</span>
                    <span className="tabular-nums text-ink-soft">{s.score}%</span>
                  </div>
                  <ProgressBar value={s.score} className="mt-1" label={(g.skillNames as Record<string, string>)[s.skill]} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-faint">{g.noSkills}</p>
          )}
        </Card>

        <Card>
          <CardHeader title={g.courses} />
          <ul className="mt-4 space-y-4">
            {p.courses.map((c) => (
              <li key={c.slug} data-testid="course-progress">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">
                    <Badge tone="brand">{c.level}</Badge> {c.title}
                  </span>
                  <span className="tabular-nums text-ink-soft">{fmt(g.lessons, { done: c.done, total: c.total })}</span>
                </div>
                <ProgressBar value={Math.round((c.done / c.total) * 100)} className="mt-1.5" label={c.title} />
                {c.avgScore != null && <p className="mt-1 text-xs text-ink-faint">{fmt(g.avg, { n: c.avgScore })}</p>}
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl bg-surface-muted px-4 py-3 text-sm">
            {p.placement ? (
              <p className="flex items-center gap-2">
                <Gauge className="size-4 text-brand" aria-hidden /> {fmt(g.placement, { level: p.placement.level })} · {tashkentDate(p.placement.date)}
              </p>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink-soft">{g.noPlacement}</span>
                <LinkButton href="/placement" size="sm" variant="secondary">{g.placementCta}</LinkButton>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader title={g.recent} />
        {p.recent.length ? (
          <ul className="mt-3 divide-y divide-line">
            {p.recent.map((r) => (
              <li key={r.lessonId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <Link href={`/lesson/${r.lessonId}`} className="min-w-0 truncate font-medium hover:text-brand">{r.title}</Link>
                <span className="flex shrink-0 items-center gap-2 text-ink-soft">
                  {r.score != null && <Badge tone={r.score >= 70 ? 'success' : 'warning'}>{Math.round(r.score)}%</Badge>}
                  {tashkentDate(r.completedAt)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-faint">{g.noRecent}</p>
        )}
      </Card>
    </div>
  );
}
