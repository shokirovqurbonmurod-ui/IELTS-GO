import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight, BookMarked, CalendarClock, CheckCircle2, Coins, Compass, Crown, Flame, Info, PlayCircle, Sparkles, Star, Target, TrendingUp, Trophy, Zap,
} from 'lucide-react';
import type { DashboardResponse, GamificationSummary } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge, EmptyState } from '@/components/ui/misc';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { LinkButton } from '@/components/ui/button';
import { Reveal } from '@/components/ui/reveal';
import { WeeklyChart } from '@/components/dashboard/weekly-chart';
import { SkillBars } from '@/components/dashboard/skill-bars';

export const metadata: Metadata = { title: 'Dashboard' };

function greetingKey(hour: number) {
  if (hour < 12) return 'greetingMorning' as const;
  if (hour < 18) return 'greetingAfternoon' as const;
  return 'greetingEvening' as const;
}

export default async function DashboardPage() {
  const [{ t, locale }, d, gam] = await Promise.all([getDictionary(), apiFetch<DashboardResponse>('/dashboard'), apiFetch<GamificationSummary>('/gamification')]);
  if (!d.user.onboarded) redirect('/onboarding');
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Tashkent' }).format(new Date()));
  const goalPct = (d.dailyGoal.minutesToday / d.dailyGoal.goalMinutes) * 100;
  const lessonPct = d.lessons.totalInPath ? (d.lessons.completed / d.lessons.totalInPath) * 100 : 0;
  const vocabPct = d.dailyVocabulary.goal ? (d.dailyVocabulary.learnedToday / d.dailyVocabulary.goal) * 100 : 0;
  const weekMinutes = d.weekly.reduce((s, x) => s + x.minutes, 0);

  return (
    <div className="space-y-6">
      {d.usesDemoContent && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-ink-soft" role="note">
          <Info className="mt-0.5 size-4 shrink-0 text-warning" />
          <p>
            <Badge tone="warning" className="mr-2">{t.common.demoData}</Badge>
            {t.common.demoBanner}
          </p>
        </div>
      )}

      {/* Hero */}
      <Reveal>
        <section className="relative overflow-hidden rounded-[1.75rem] bg-brand-gradient p-6 text-white shadow-[0_24px_60px_-28px_var(--brand)] sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-white/10 blur-2xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-28 right-40 size-64 rounded-full bg-white/10 blur-2xl" aria-hidden />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {fmt(t.dashboard[greetingKey(hour)], { name: d.user.firstName })} 👋
              </h1>
              <p className="mt-1.5 text-white/80">{t.dashboard.subtitle}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
                  <Compass className="size-4" />
                  {t.dashboard.currentLevel}:{' '}
                  <strong>{d.user.currentLevel ? `${d.user.currentLevel} · ${t.onboarding.cefr[d.user.currentLevel]}` : t.dashboard.noLevel}</strong>
                </span>
                {d.user.targetLevel && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
                    <Target className="size-4" />
                    {t.dashboard.target}: <strong>{d.user.targetLevel}</strong>
                  </span>
                )}
              </div>
            </div>
            {!d.user.placementCompleted && (
              <Link
                href="/placement"
                className="group rounded-2xl bg-white/12 p-4 backdrop-blur transition-colors hover:bg-white/20 md:max-w-xs"
              >
                <p className="text-sm font-semibold">{t.dashboard.takePlacement}</p>
                <p className="mt-0.5 text-xs text-white/75">{t.dashboard.placementHint}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-ink">
                  {t.placement.start} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            )}
          </div>
        </section>
      </Reveal>

      {/* Stat tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal delay={0.05}>
          <Card className="flex h-full items-center gap-5">
            <ProgressRing value={goalPct} size={96} stroke={9} label={`${t.dashboard.dailyGoal}: ${d.dailyGoal.minutesToday}/${d.dailyGoal.goalMinutes}`}>
              <div>
                <p className="font-display text-xl font-bold tabular-nums">{d.dailyGoal.minutesToday}</p>
                <p className="text-[11px] text-ink-faint">/ {d.dailyGoal.goalMinutes} {t.common.minutes}</p>
              </div>
            </ProgressRing>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t.dashboard.dailyGoal}</p>
              <p className="mt-1 text-sm font-medium text-ink">
                {d.dailyGoal.completed ? t.dashboard.goalDone : fmt(t.dashboard.goalLeft, { n: d.dailyGoal.goalMinutes - d.dailyGoal.minutesToday })}
              </p>
            </div>
          </Card>
        </Reveal>

        <Reveal delay={0.1}>
          <Card className="h-full">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t.dashboard.streak}</p>
              <span className={`grid size-9 place-items-center rounded-xl ${d.streak.current > 0 ? 'bg-orange-500/15 text-orange-500' : 'bg-surface-muted text-ink-faint'}`}>
                <Flame className="size-5" />
              </span>
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">
              {d.streak.current} <span className="text-base font-semibold text-ink-faint">{t.common.days}</span>
            </p>
            <p className="mt-1 text-xs text-ink-faint">
              {d.streak.studiedToday ? fmt(t.dashboard.longest, { n: d.streak.longest }) : t.dashboard.studyToday}
            </p>
          </Card>
        </Reveal>

        <Reveal delay={0.15}>
          <Card className="h-full">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t.dashboard.totalXp}</p>
              <span className="grid size-9 place-items-center rounded-xl bg-violet/15 text-violet">
                <Zap className="size-5" />
              </span>
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">{d.xp.total.toLocaleString(locale)}</p>
            <p className="mt-1 text-xs font-medium text-success">{fmt(t.dashboard.thisWeek, { n: d.xp.thisWeek })}</p>
          </Card>
        </Reveal>

        <Reveal delay={0.2}>
          <Card className="h-full">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{t.dashboard.lessonsDone}</p>
              <span className="grid size-9 place-items-center rounded-xl bg-success/15 text-success">
                <Trophy className="size-5" />
              </span>
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">{d.lessons.completed}</p>
            <p className="mb-2 mt-1 text-xs text-ink-faint">{fmt(t.dashboard.ofPath, { n: d.lessons.totalInPath })}</p>
            <ProgressBar value={lessonPct} label={t.dashboard.lessonsDone} />
          </Card>
        </Reveal>
      </div>

      {/* Today's missions, coins, XP level */}
      <Reveal delay={0.05}>
        <Card data-testid="dashboard-missions">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex items-center gap-4 lg:w-64 lg:shrink-0">
              <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-gradient font-display text-xl font-bold text-white">{gam.level.level}</div>
              <div className="min-w-0">
                <p className="font-display text-base font-semibold">{fmt(t.gamification.level, { n: gam.level.level })}</p>
                <p className="flex items-center gap-3 text-xs text-ink-faint">
                  <span className="inline-flex items-center gap-1 font-semibold text-warning">
                    <Coins className="size-3.5" aria-hidden /> {gam.coins}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Crown className="size-3.5" aria-hidden /> {t.gamification.tiers[gam.leagueTier]}
                  </span>
                </p>
                <ProgressBar value={(gam.level.xpInLevel / gam.level.xpForNext) * 100} className="mt-2 h-1.5" label={fmt(t.gamification.level, { n: gam.level.level })} />
              </div>
            </div>
            <ul className="grid flex-1 gap-2 sm:grid-cols-3">
              {gam.missions.map((m) => (
                <li key={m.key} className="rounded-xl bg-surface-muted px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
                    {m.progress >= m.target ? <CheckCircle2 className="size-3.5 shrink-0 text-success" aria-hidden /> : <Target className="size-3.5 shrink-0 text-ink-faint" aria-hidden />}
                    <span className="truncate">{fmt(t.gamification.mission[m.key], { n: m.target })}</span>
                  </p>
                  <ProgressBar value={(m.progress / m.target) * 100} className="mt-2 h-1.5" label={t.gamification.mission[m.key]} />
                </li>
              ))}
            </ul>
            <LinkButton href="/achievements" variant="secondary" size="sm" className="shrink-0" icon={<ArrowRight className="size-4" />}>
              {t.gamification.missions}
            </LinkButton>
          </div>
        </Card>
      </Reveal>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Continue learning */}
        <Reveal delay={0.1} className="xl:col-span-2">
          <Card className="h-full">
            <CardHeader title={t.dashboard.continue} icon={<PlayCircle className="size-4" />} />
            {d.continueLearning ? (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-brand-gradient font-display text-2xl font-bold text-white">
                  {d.continueLearning.level}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-ink-faint">
                    {d.continueLearning.courseTitle} · {fmt(t.dashboard.unit, { n: d.continueLearning.unitNumber })}: {d.continueLearning.unitTitle}
                  </p>
                  <p className="mt-1 truncate font-display text-lg font-semibold">{d.continueLearning.lessonTitle}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <ProgressBar value={d.continueLearning.progressPercent} className="max-w-xs" label={d.continueLearning.lessonTitle} />
                    <span className="text-xs font-semibold tabular-nums text-ink-soft">{d.continueLearning.progressPercent}%</span>
                  </div>
                </div>
                <LinkButton href={`/lesson/${d.continueLearning.lessonId}`} icon={<ArrowRight className="size-4" />} className="shrink-0">
                  {t.dashboard.continueCta}
                </LinkButton>
              </div>
            ) : (
              <EmptyState icon={<Compass className="size-6" />} title={t.dashboard.noContinue} text={t.dashboard.noContinueHint} />
            )}

            <div className="mt-6 border-t border-line pt-5">
              <h3 className="mb-3 text-sm font-semibold text-ink">{t.dashboard.recommended}</h3>
              {d.recommended.length ? (
                <ul className="grid gap-3 sm:grid-cols-3">
                  {d.recommended.map((r) => (
                    <li key={r.lessonId}>
                      <Link href={`/lesson/${r.lessonId}`} className="block h-full rounded-xl border border-line bg-surface-muted p-3.5 transition-colors hover:border-brand/40">
                        <Badge tone="brand">{t.skills[r.skill]}</Badge>
                        <p className="mt-2 line-clamp-2 text-sm font-semibold text-ink">{r.title}</p>
                        <p className="mt-1 text-xs text-ink-faint">
                          {r.unitTitle} · {r.estimatedMinutes} {t.common.minutes}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-faint">{t.dashboard.recommendedEmpty}</p>
              )}
            </div>
          </Card>
        </Reveal>

        {/* AI teacher shortcut */}
        <Reveal delay={0.15}>
          <Card className="relative h-full overflow-hidden">
            <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-violet/20 blur-2xl" aria-hidden />
            <CardHeader title={t.dashboard.aiTeacher} icon={<Sparkles className="size-4" />} />
            <p className="relative text-sm leading-relaxed text-ink-soft">{t.dashboard.aiTeacherText}</p>
            <div className="relative mt-4 space-y-2 text-sm">
              <div className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-surface-muted px-3.5 py-2 text-ink-soft">Present Perfect nima?</div>
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-gradient px-3.5 py-2 text-white">
                <span className="opacity-90">I have lived… ✨</span>
              </div>
            </div>
            <LinkButton href="/ai-teacher" size="sm" className="relative mt-5" icon={<Sparkles className="size-4" aria-hidden />}>
              {t.dashboard.aiTeacherCta}
            </LinkButton>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {/* Weekly */}
        <Reveal delay={0.1}>
          <Card className="h-full">
            <CardHeader
              title={t.dashboard.weekly}
              icon={<TrendingUp className="size-4" />}
              action={<span className="text-sm font-semibold tabular-nums text-ink-soft">{weekMinutes} {t.common.minutes}</span>}
            />
            {weekMinutes > 0 ? (
              <WeeklyChart data={d.weekly} locale={locale} goal={d.dailyGoal.goalMinutes} label={t.dashboard.minutesStudied} />
            ) : (
              <EmptyState title={t.dashboard.weeklyEmpty} />
            )}
          </Card>
        </Reveal>

        {/* Skills */}
        <Reveal delay={0.15}>
          <Card className="h-full">
            <CardHeader title={t.dashboard.skills} subtitle={t.dashboard.skillsHint} icon={<Star className="size-4" />} />
            <SkillBars skills={d.skills} t={t} />
          </Card>
        </Reveal>

        {/* Vocabulary */}
        <Reveal delay={0.2}>
          <Card className="h-full">
            <CardHeader
              title={t.dashboard.vocab}
              icon={<BookMarked className="size-4" />}
              action={<Badge tone="brand">{fmt(t.dashboard.vocabProgress, { a: d.dailyVocabulary.learnedToday, b: d.dailyVocabulary.goal })}</Badge>}
            />
            <ProgressBar value={vocabPct} className="mb-4" label={t.dashboard.vocab} />
            {d.dailyVocabulary.preview.length ? (
              <ul className="divide-y divide-line">
                {d.dailyVocabulary.preview.map((w) => (
                  <li key={w.id} className="flex items-baseline justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <span className="font-semibold text-ink">{w.word}</span>
                      {w.ipa && <span className="ml-2 font-mono text-xs text-ink-faint">{w.ipa}</span>}
                    </div>
                    <span className="truncate text-sm text-ink-soft">{w.translation ?? '—'}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={t.dashboard.vocabEmpty} />
            )}
            {d.dailyVocabulary.dueForReview > 0 && (
              <p className="mt-3 text-xs font-medium text-warning">{fmt(t.dashboard.vocabDue, { n: d.dailyVocabulary.dueForReview })}</p>
            )}
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal delay={0.1}>
          <Card className="h-full">
            <CardHeader title={t.dashboard.upcomingExams} icon={<CalendarClock className="size-4" />} />
            {d.upcomingExams.length ? (
              <ul className="space-y-2">
                {d.upcomingExams.map((e) => (
                  <li key={e.id} className="flex items-center justify-between rounded-xl bg-surface-muted px-3.5 py-2.5 text-sm">
                    <span className="font-medium">{e.title}</span>
                    <span className="text-ink-faint">{new Date(e.scheduledAt).toLocaleDateString(locale)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={t.dashboard.noExams} />
            )}
          </Card>
        </Reveal>
        <Reveal delay={0.15}>
          <Card className="h-full">
            <CardHeader title={t.dashboard.dailyChallenge} icon={<Target className="size-4" />} />
            <p className="text-sm text-ink-soft">{t.dashboard.dailyChallengeText}</p>
            <ul className="mt-4 space-y-4 text-sm">
              <li>
                <div className="mb-1.5 flex items-center justify-between">
                  <span>{t.dashboard.dailyGoal}</span>
                  <span className="tabular-nums text-ink-faint">{d.dailyGoal.minutesToday}/{d.dailyGoal.goalMinutes} {t.common.minutes}</span>
                </div>
                <ProgressBar value={goalPct} label={t.dashboard.dailyGoal} />
              </li>
              <li>
                <div className="mb-1.5 flex items-center justify-between">
                  <span>{t.dashboard.vocab}</span>
                  <span className="tabular-nums text-ink-faint">{d.dailyVocabulary.learnedToday}/{d.dailyVocabulary.goal}</span>
                </div>
                <ProgressBar value={vocabPct} label={t.dashboard.vocab} />
              </li>
            </ul>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
