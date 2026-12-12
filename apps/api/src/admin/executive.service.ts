import { Injectable } from '@nestjs/common';
import { addDays, toLocalIsoDate, type ExecutiveKpis, type KpiAlert, type KpiTile } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';

const TZ = 'Asia/Tashkent';
const DAY = 86_400_000;
const n = (v: unknown) => Number(v ?? 0);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

function monthStart(d: Date, delta = 0): Date {
  const [y, m] = toLocalIsoDate(d, TZ).split('-').map(Number) as [number, number];
  const idx = y * 12 + (m - 1) + delta;
  const yy = Math.floor(idx / 12);
  const mm = (idx % 12) + 1;
  return new Date(`${yy}-${String(mm).padStart(2, '0')}-01T00:00:00+05:00`);
}

/**
 * One screen for the leadership: growth, engagement, learning, money, teaching quality, community
 * and platform health. Every number is counted from real records; previous-period values come from
 * the same query over the preceding window of equal length.
 */
@Injectable()
export class ExecutiveService {
  constructor(private readonly prisma: PrismaService) {}
  private get db() {
    return this.prisma.client;
  }

  /** count(*) of a table in [from, to). Table and column names are constants from this file. */
  private async windowCount(table: string, column: string, from: Date, to: Date, extra = 'true') {
    const r = await this.db.$queryRawUnsafe<{ c: bigint }[]>(`select count(*) as c from ${table} where ${column} >= $1 and ${column} < $2 and ${extra}`, from, to);
    return n(r[0]?.c);
  }
  private async pair(table: string, column: string, days: number, now: Date, extra?: string): Promise<[number, number]> {
    const a = new Date(now.getTime() - days * DAY);
    const b = new Date(now.getTime() - 2 * days * DAY);
    return Promise.all([this.windowCount(table, column, a, now, extra), this.windowCount(table, column, b, a, extra)]);
  }

  async kpis(now = new Date()): Promise<ExecutiveKpis> {
    const db = this.db;
    const today = toLocalIsoDate(now, TZ);
    const d = (iso: string) => new Date(iso);
    const active = `(minutes > 0 or xp > 0)`;

    const activeUsers = async (fromIso: string, toIso: string) =>
      n((await db.$queryRawUnsafe<{ c: bigint }[]>(`select count(distinct user_id) as c from daily_activity where date >= $1::date and date <= $2::date and ${active}`, fromIso, toIso))[0]?.c);

    const [
      totalUsers, signups7, signups30, onboarded30, placementDone,
      dau, dauPrev, wau, wauPrev, mau, mauPrev,
      lessons7, exercises7, minutes7, goalDays7, activeDays7,
      mocks30, avgBand, avgBandPrev, writing7, speaking7, notebook7, reviewed7, reviewedPrev7,
      revMonth, revPrev, mrrRows, paying, payers30, rev30, failed30, failedPrev30,
      classes, inClasses, att30, hw30,
      pendingReviews, staleReviews, clubs7, rsvps30, chat7, telegramLinked,
      ai7, aiPrev7, aiCost30, aiCostPrev30, openReports, expiring7,
      daily,
    ] = await Promise.all([
      db.user.count({ where: { status: { not: 'DELETED' } } }),
      this.pair('users', 'created_at', 7, now),
      this.pair('users', 'created_at', 30, now),
      db.user.count({ where: { createdAt: { gte: new Date(now.getTime() - 30 * DAY) }, profile: { onboardedAt: { not: null } } } }),
      db.profile.count({ where: { placementCompletedAt: { not: null } } }),
      activeUsers(today, today),
      activeUsers(addDays(today, -1), addDays(today, -1)),
      activeUsers(addDays(today, -6), today),
      activeUsers(addDays(today, -13), addDays(today, -7)),
      activeUsers(addDays(today, -29), today),
      activeUsers(addDays(today, -59), addDays(today, -30)),
      this.pair('lesson_progress', 'completed_at', 7, now),
      this.pair('exercise_attempts', 'created_at', 7, now),
      db.dailyActivity.aggregate({ _sum: { minutes: true }, where: { date: { gte: d(addDays(today, -6)) } } }),
      db.dailyActivity.count({ where: { date: { gte: d(addDays(today, -6)) }, goalMet: true } }),
      db.dailyActivity.count({ where: { date: { gte: d(addDays(today, -6)) }, OR: [{ minutes: { gt: 0 } }, { xp: { gt: 0 } }] } }),
      this.pair('exam_attempts', 'submitted_at', 30, now, `status = 'SUBMITTED' and exists (select 1 from ielts_assessments i where i.attempt_id = exam_attempts.id)`),
      db.ieltsAssessment.aggregate({ _avg: { overallBand: true }, where: { createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
      db.ieltsAssessment.aggregate({ _avg: { overallBand: true }, where: { createdAt: { gte: new Date(now.getTime() - 60 * DAY), lt: new Date(now.getTime() - 30 * DAY) } } }),
      this.pair('writing_submissions', 'submitted_at', 7, now),
      this.pair('speaking_attempts', 'created_at', 7, now),
      this.pair('notebook_entries', 'created_at', 7, now),
      db.dailyActivity.aggregate({ _sum: { wordsReviewed: true }, where: { date: { gte: d(addDays(today, -6)) } } }),
      db.dailyActivity.aggregate({ _sum: { wordsReviewed: true }, where: { date: { gte: d(addDays(today, -13)), lt: d(addDays(today, -6)) } } }),
      db.payment.aggregate({ _sum: { amount: true }, where: { status: 'SUCCEEDED', paidAt: { gte: monthStart(now) } } }),
      db.payment.aggregate({ _sum: { amount: true }, where: { status: 'SUCCEEDED', paidAt: { gte: monthStart(now, -1), lt: monthStart(now) } } }),
      db.subscription.findMany({ where: { status: 'ACTIVE', currentPeriodEnd: { gt: now } }, select: { userId: true, plan: { select: { priceMonthlyUzs: true } } } }),
      db.subscription.groupBy({ by: ['userId'], where: { status: 'ACTIVE', currentPeriodEnd: { gt: now }, plan: { priceMonthlyUzs: { gt: 0 } } } }).then((r) => r.length),
      db.payment.groupBy({ by: ['userId'], where: { status: 'SUCCEEDED', paidAt: { gte: new Date(now.getTime() - 30 * DAY) } } }).then((r) => r.length),
      db.payment.aggregate({ _sum: { amount: true }, where: { status: 'SUCCEEDED', paidAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
      this.pair('payments', 'created_at', 30, now, `status = 'FAILED'`),
      db.payment.count({ where: { status: 'FAILED', createdAt: { gte: new Date(now.getTime() - 60 * DAY), lt: new Date(now.getTime() - 30 * DAY) } } }),
      db.class.count({ where: { archived: false } }),
      db.classMember.groupBy({ by: ['userId'], where: { class: { archived: false } } }).then((r) => r.length),
      db.attendance.groupBy({ by: ['present'], where: { date: { gte: d(addDays(today, -29)) } }, _count: { _all: true } }),
      db.$queryRaw<{ done: bigint; expected: bigint }[]>`
        select
          (select count(*) from assignment_submissions s join assignments a on a.id = s.assignment_id
             where a.created_at >= ${new Date(now.getTime() - 30 * DAY)} and (s.completed_at is not null or s.submitted_at is not null)) as done,
          (select count(*) from assignments a join class_members m on m.class_id = a.class_id
             where a.created_at >= ${new Date(now.getTime() - 30 * DAY)}) as expected`,
      db.aiFeedback.count({ where: { writingId: { not: null }, reviewStatus: 'PENDING' } }),
      db.aiFeedback.count({ where: { writingId: { not: null }, reviewStatus: 'PENDING', createdAt: { lt: new Date(now.getTime() - 2 * DAY) } } }),
      db.speakingClub.count({ where: { cancelledAt: null, startsAt: { gte: now, lt: new Date(now.getTime() + 7 * DAY) } } }),
      db.clubRsvp.count({ where: { createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
      this.pair('chat_messages', 'created_at', 7, now),
      db.telegramLink.count(),
      db.aiUsage.aggregate({ _sum: { messages: true }, where: { date: { gte: d(addDays(today, -6)) } } }),
      db.aiUsage.aggregate({ _sum: { messages: true }, where: { date: { gte: d(addDays(today, -13)), lt: d(addDays(today, -6)) } } }),
      db.aiUsage.aggregate({ _sum: { costMicroUsd: true }, where: { date: { gte: d(addDays(today, -29)) } } }),
      db.aiUsage.aggregate({ _sum: { costMicroUsd: true }, where: { date: { gte: d(addDays(today, -59)), lt: d(addDays(today, -29)) } } }),
      db.chatReport.count({ where: { status: 'OPEN' } }),
      db.subscription.count({ where: { status: 'ACTIVE', cancelAtPeriodEnd: true, currentPeriodEnd: { gt: now, lt: new Date(now.getTime() + 7 * DAY) } } }),
      db.$queryRaw<{ day: string; signups: bigint; active: bigint; lessons: bigint; revenue: bigint }[]>`
        with days as (
          select generate_series(${addDays(today, -29)}::date, ${today}::date, interval '1 day')::date as day
        )
        select to_char(days.day, 'YYYY-MM-DD') as day,
          (select count(*) from users u where (u.created_at at time zone 'Asia/Tashkent')::date = days.day) as signups,
          (select count(*) from daily_activity a where a.date = days.day and (a.minutes > 0 or a.xp > 0)) as active,
          (select count(*) from lesson_progress l where (l.completed_at at time zone 'Asia/Tashkent')::date = days.day) as lessons,
          (select coalesce(sum(p.amount), 0) from payments p where p.status = 'SUCCEEDED' and (p.paid_at at time zone 'Asia/Tashkent')::date = days.day) as revenue
        from days order by days.day`,
    ]);

    const present = n(att30.find((a) => a.present)?._count._all);
    const absent = n(att30.find((a) => !a.present)?._count._all);
    const hw = hw30[0];
    const mrr = mrrRows.reduce((s, r) => s + r.plan.priceMonthlyUzs, 0);
    const uzs = (v: unknown) => Math.round(n(v) / 100);
    const band = (v: unknown) => (v == null ? null : Math.round(Number(v) * 10) / 10);

    const t = (key: string, value: number | null, unit: KpiTile['unit'], prev: number | null = null, extra: Partial<KpiTile> = {}): KpiTile => ({ key, value, unit, prev, ...extra });

    const alerts: KpiAlert[] = [];
    if (staleReviews) alerts.push({ key: 'staleReviews', n: staleReviews, href: '/mentor/reviews', level: staleReviews > 10 ? 'critical' : 'warning' });
    if (failed30[0]) alerts.push({ key: 'failedPayments', n: failed30[0], href: '/admin/payments', level: 'warning' });
    if (openReports) alerts.push({ key: 'openReports', n: openReports, href: '/admin/chat-reports', level: openReports > 5 ? 'critical' : 'warning' });
    if (expiring7) alerts.push({ key: 'expiringSubs', n: expiring7, href: '/admin/subscriptions', level: 'warning' });

    return {
      generatedAt: now.toISOString(),
      alerts,
      sections: [
        {
          key: 'growth',
          tiles: [
            t('totalUsers', totalUsers, 'count', null, { href: '/admin/users' }),
            t('signups7', signups7[0], 'count', signups7[1]),
            t('signups30', signups30[0], 'count', signups30[1]),
            t('onboarding', pct(onboarded30, signups30[0]), 'pct'),
            t('placement', pct(placementDone, totalUsers), 'pct', null, { href: '/admin/analytics/placement' }),
          ],
        },
        {
          key: 'engagement',
          tiles: [
            t('dau', dau, 'count', dauPrev, { href: '/admin/analytics/activity' }),
            t('wau', wau, 'count', wauPrev),
            t('mau', mau, 'count', mauPrev),
            t('stickiness', pct(dau, mau), 'pct'),
            t('minutesPerActive', wau ? Math.round(n(minutes7._sum.minutes) / wau) : null, 'min'),
            t('goalRate', pct(goalDays7, activeDays7), 'pct'),
            t('lessons7', lessons7[0], 'count', lessons7[1], { href: '/admin/analytics/lessons' }),
            t('exercises7', exercises7[0], 'count', exercises7[1]),
          ],
        },
        {
          key: 'learning',
          tiles: [
            t('mocks30', mocks30[0], 'count', mocks30[1]),
            t('avgBand', band(avgBand._avg.overallBand), 'band', band(avgBandPrev._avg.overallBand)),
            t('writing7', writing7[0], 'count', writing7[1]),
            t('speaking7', speaking7[0], 'count', speaking7[1]),
            t('notebook7', notebook7[0], 'count', notebook7[1]),
            t('wordReviews7', n(reviewed7._sum.wordsReviewed), 'count', n(reviewedPrev7._sum.wordsReviewed)),
          ],
        },
        {
          key: 'revenue',
          tiles: [
            t('revenueMonth', uzs(revMonth._sum.amount), 'uzs', uzs(revPrev._sum.amount), { href: '/admin/payments' }),
            t('mrr', mrr, 'uzs', null, { href: '/admin/subscriptions' }),
            t('paying', paying, 'count'),
            t('conversion', pct(paying, totalUsers), 'pct'),
            t('arppu', payers30 ? Math.round(uzs(rev30._sum.amount) / payers30) : null, 'uzs'),
            t('failedPayments', failed30[0], 'count', failedPrev30, { inverse: true, href: '/admin/payments' }),
          ],
        },
        {
          key: 'teaching',
          tiles: [
            t('classes', classes, 'count'),
            t('learnersInClasses', inClasses, 'count'),
            t('attendance', pct(present, present + absent), 'pct'),
            t('homework', pct(n(hw?.done), n(hw?.expected)), 'pct'),
            t('pendingReviews', pendingReviews, 'count', null, { inverse: true, href: '/mentor/reviews' }),
          ],
        },
        {
          key: 'community',
          tiles: [
            t('clubs7', clubs7, 'count'),
            t('rsvps30', rsvps30, 'count'),
            t('chat7', chat7[0], 'count', chat7[1]),
            t('telegram', telegramLinked, 'count', null, { href: '/admin/system' }),
          ],
        },
        {
          key: 'platform',
          tiles: [
            t('ai7', n(ai7._sum.messages), 'count', n(aiPrev7._sum.messages)),
            t('aiCost30', Math.round(n(aiCost30._sum.costMicroUsd) / 10_000) / 100, 'usd', Math.round(n(aiCostPrev30._sum.costMicroUsd) / 10_000) / 100, { inverse: true }),
            t('openReports', openReports, 'count', null, { inverse: true, href: '/admin/chat-reports' }),
          ],
        },
      ],
      daily: daily.map((r) => ({ date: r.day, signups: n(r.signups), active: n(r.active), lessons: n(r.lessons), revenueUzs: uzs(r.revenue) })),
    };
  }
}
