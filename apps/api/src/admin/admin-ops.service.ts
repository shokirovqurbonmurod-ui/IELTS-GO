import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  CEFR_LEVELS,
  PLAN_RANK,
  addDays,
  addMonths,
  toLocalIsoDate,
  weekStartOf,
  type ActivityAnalytics,
  type AdminCourseTree,
  type AdminQuestionRow,
  type AdminQuestionsQuery,
  type AdminSessionRow,
  type AdminSubscriptionRow,
  type AdminSubsQuery,
  type BroadcastDto,
  type BroadcastHistoryRow,
  type ContentStatusKey,
  type GamificationAnalytics,
  type GrantSubscriptionDto,
  type LessonAnalyticsRow,
  type Paged,
  type PlacementAnalytics,
  type PlanKey,
  type Segment,
  type SystemStatus,
} from '@ea/shared';
import { AuditService } from '../audit/audit.service.js';
import { BillingService } from '../billing/billing.service.js';
import { env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RequestUser } from '../common/decorators.js';
import { AdminService } from './admin.service.js';

const TZ = 'Asia/Tashkent';
const STARTED_AT = new Date();
const DAY = 86_400_000;

@Injectable()
export class AdminOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly admin: AdminService,
    private readonly billing: BillingService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  /* ============================== analytics ============================== */

  async activity(now = new Date()): Promise<ActivityAnalytics> {
    const today = toLocalIsoDate(now, TZ);
    const since = addDays(today, -29);
    const [rows, ret] = await Promise.all([
      this.db.$queryRaw<{ day: string; active: bigint; minutes: bigint; lessons: bigint; xp: bigint }[]>`
        SELECT to_char(date, 'YYYY-MM-DD') AS day,
               count(*) FILTER (WHERE minutes > 0 OR xp > 0) AS active,
               coalesce(sum(minutes), 0) AS minutes,
               coalesce(sum(lessons_completed), 0) AS lessons,
               coalesce(sum(xp), 0) AS xp
        FROM daily_activity WHERE date >= ${new Date(since)}::date
        GROUP BY 1`,
      // Cohort: users who signed up 15–44 days ago; were they active in their 1st / 2nd week?
      this.db.$queryRaw<{ total: bigint; w1: bigint; w2: bigint }[]>`
        WITH c AS (
          SELECT id, (created_at AT TIME ZONE 'Asia/Tashkent')::date AS d FROM users
          WHERE created_at >= ${new Date(now.getTime() - 44 * DAY)} AND created_at < ${new Date(now.getTime() - 15 * DAY)}
        )
        SELECT count(*) AS total,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM daily_activity a WHERE a.user_id = c.id AND a.date BETWEEN c.d + 1 AND c.d + 7 AND (a.minutes > 0 OR a.xp > 0))) AS w1,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM daily_activity a WHERE a.user_id = c.id AND a.date BETWEEN c.d + 8 AND c.d + 14 AND (a.minutes > 0 OR a.xp > 0))) AS w2
        FROM c`,
    ]);
    const by = new Map(rows.map((r) => [r.day, r]));
    const days = Array.from({ length: 30 }, (_, i) => {
      const date = addDays(since, i);
      const r = by.get(date);
      return { date, active: Number(r?.active ?? 0), minutes: Number(r?.minutes ?? 0), lessons: Number(r?.lessons ?? 0), xp: Number(r?.xp ?? 0) };
    });
    const totalActive = days.reduce((s, d) => s + d.active, 0);
    const totalMinutes = days.reduce((s, d) => s + d.minutes, 0);
    const r = ret[0];
    const cohort = Number(r?.total ?? 0);
    return {
      days,
      retention: {
        cohort,
        week1: cohort ? Math.round((Number(r!.w1) / cohort) * 100) : 0,
        week2: cohort ? Math.round((Number(r!.w2) / cohort) * 100) : 0,
      },
      avgMinutesPerActive: totalActive ? Math.round(totalMinutes / totalActive) : 0,
    };
  }

  async lessons(): Promise<LessonAnalyticsRow[]> {
    const [courses, started, completed] = await Promise.all([
      this.db.course.findMany({
        orderBy: [{ level: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
        include: {
          level: true,
          units: { orderBy: { number: 'asc' }, include: { lessons: { orderBy: { sortOrder: 'asc' } } } },
        },
      }),
      this.db.lessonProgress.groupBy({ by: ['lessonId'], _count: { _all: true } }),
      this.db.lessonProgress.groupBy({ by: ['lessonId'], where: { completedAt: { not: null } }, _count: { _all: true }, _avg: { score: true } }),
    ]);
    const s = new Map(started.map((x) => [x.lessonId, x._count._all]));
    const c = new Map(completed.map((x) => [x.lessonId, x]));
    return courses.flatMap((co) =>
      co.units.flatMap((u) =>
        u.lessons.map((l) => {
          const done = c.get(l.id);
          return {
            id: l.id,
            course: co.title,
            level: co.level.code,
            unit: u.number,
            title: l.title,
            type: l.type,
            status: l.status,
            started: s.get(l.id) ?? 0,
            completed: done?._count._all ?? 0,
            avgScore: done?._avg.score == null ? null : Math.round(Number(done._avg.score)),
          };
        }),
      ),
    );
  }

  async placement(now = new Date()): Promise<PlacementAnalytics> {
    const [completed, last30d, notTaken, byLevel] = await Promise.all([
      this.db.profile.count({ where: { placementCompletedAt: { not: null } } }),
      this.db.profile.count({ where: { placementCompletedAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
      this.db.profile.count({ where: { placementCompletedAt: null, user: { status: 'ACTIVE' } } }),
      this.db.profile.groupBy({ by: ['currentLevel'], where: { placementCompletedAt: { not: null } }, _count: { _all: true } }),
    ]);
    const m = new Map(byLevel.map((b) => [b.currentLevel, b._count._all]));
    return { completed, last30d, notTaken, byLevel: CEFR_LEVELS.map((level) => ({ level, count: m.get(level) ?? 0 })) };
  }

  async gamification(now = new Date()): Promise<GamificationAnalytics> {
    const weekStart = weekStartOf(toLocalIsoDate(now, TZ));
    const since30 = new Date(now.getTime() - 30 * DAY);
    const [xp7d, issued, spent, top, achievements, tiers] = await Promise.all([
      this.db.xpEvent.aggregate({ _sum: { amount: true }, where: { createdAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
      this.db.coinTransaction.aggregate({ _sum: { amount: true }, where: { createdAt: { gte: since30 }, amount: { gt: 0 } } }),
      this.db.coinTransaction.aggregate({ _sum: { amount: true }, where: { createdAt: { gte: since30 }, amount: { lt: 0 } } }),
      this.db.xpEvent.groupBy({
        by: ['userId'],
        where: { createdAt: { gte: new Date(`${weekStart}T00:00:00+05:00`) } },
        _sum: { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
        take: 10,
      }),
      this.db.achievement.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { users: true } } } }),
      this.db.profile.groupBy({ by: ['leagueTier'], _count: { _all: true } }),
    ]);
    const users = await this.db.user.findMany({ where: { id: { in: top.map((t) => t.userId) } }, select: { id: true, email: true, profile: { select: { fullName: true } } } });
    const u = new Map(users.map((x) => [x.id, x]));
    return {
      xp7d: xp7d._sum.amount ?? 0,
      coinsIssued30d: issued._sum.amount ?? 0,
      coinsSpent30d: Math.abs(spent._sum.amount ?? 0),
      topWeek: top.map((t) => ({ userId: t.userId, email: u.get(t.userId)?.email ?? '', fullName: u.get(t.userId)?.profile?.fullName ?? '', xp: t._sum.amount ?? 0 })),
      achievements: achievements.map((a) => ({ key: a.key, title: a.title, earned: a._count.users, coinReward: a.coinReward })),
      tiers: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'].map((tier) => ({ tier, count: tiers.find((x) => x.leagueTier === tier)?._count._all ?? 0 })),
    };
  }

  /* ============================== sessions ============================== */

  async sessions(page: number, now = new Date()): Promise<Paged<AdminSessionRow>> {
    // One row per login (token family): the newest live token of each family.
    const where = { revokedAt: null, expiresAt: { gt: now } };
    const [families, rows] = await Promise.all([
      this.db.refreshToken.groupBy({ by: ['familyId'], where }).then((r) => r.length),
      this.db.refreshToken.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        distinct: ['familyId'],
        skip: (page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
        include: { user: { select: { email: true, profile: { select: { fullName: true } } } } },
      }),
    ]);
    return {
      total: families,
      page,
      pageSize: ADMIN_PAGE_SIZE,
      items: rows.map((r) => ({
        familyId: r.familyId,
        userId: r.userId,
        email: r.user.email,
        fullName: r.user.profile?.fullName ?? '',
        userAgent: r.userAgent,
        ip: r.ipAddress,
        createdAt: r.createdAt.toISOString(),
        expiresAt: r.expiresAt.toISOString(),
      })),
    };
  }

  async revokeSession(actor: RequestUser, familyId: string, ip?: string) {
    const token = await this.db.refreshToken.findFirst({ where: { familyId }, select: { userId: true } });
    if (!token) throw new NotFoundException({ message: 'Session not found', code: 'session.notFound' });
    await this.admin.assertCanManage(actor, token.userId);
    await this.db.refreshToken.updateMany({ where: { familyId, revokedAt: null }, data: { revokedAt: new Date() } });
    this.audit.log('admin.session.revoke', { actorId: actor.id, entityType: 'user', entityId: token.userId, ip, metadata: { familyId } });
  }

  /* ============================== content ============================== */

  async courses(): Promise<AdminCourseTree[]> {
    const rows = await this.db.course.findMany({
      orderBy: [{ level: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        level: true,
        units: {
          orderBy: { number: 'asc' },
          include: { lessons: { orderBy: { sortOrder: 'asc' }, include: { _count: { select: { exercises: true } } } } },
        },
      },
    });
    return rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      level: c.level.code,
      status: c.status as ContentStatusKey,
      isDemo: c.isDemo,
      units: c.units.map((u) => ({
        id: u.id,
        number: u.number,
        title: u.title,
        status: u.status as ContentStatusKey,
        lessons: u.lessons.map((l) => ({ id: l.id, title: l.title, type: l.type, status: l.status as ContentStatusKey, exercises: l._count.exercises })),
      })),
    }));
  }

  async setContentStatus(actor: RequestUser, kind: 'lesson' | 'unit', id: string, status: 'DRAFT' | 'PUBLISHED', ip?: string) {
    const found = kind === 'lesson' ? await this.db.lesson.findUnique({ where: { id }, select: { id: true } }) : await this.db.unit.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new NotFoundException({ message: 'Not found', code: 'content.notFound' });
    if (kind === 'lesson') await this.db.lesson.update({ where: { id }, data: { status } });
    else await this.db.unit.update({ where: { id }, data: { status } });
    this.audit.log(`admin.content.${kind}.${status === 'PUBLISHED' ? 'publish' : 'unpublish'}`, { actorId: actor.id, entityType: kind, entityId: id, ip });
    return { status };
  }

  async questions(q: AdminQuestionsQuery): Promise<Paged<AdminQuestionRow>> {
    const where = {
      ...(q.q ? { prompt: { contains: q.q, mode: 'insensitive' as const } } : {}),
      ...(q.type ? { type: q.type as never } : {}),
      ...(q.skill ? { skill: q.skill as never } : {}),
    };
    const [total, rows] = await Promise.all([
      this.db.question.count({ where }),
      this.db.question.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
        include: { _count: { select: { exercises: true } } },
      }),
    ]).catch((e: unknown) => {
      // An unknown enum value in the filter is a client error, not a server error.
      if (String(e).includes('Invalid value for argument')) throw new BadRequestException({ message: 'Bad filter', code: 'validation' });
      throw e;
    });
    return {
      total,
      page: q.page,
      pageSize: ADMIN_PAGE_SIZE,
      items: rows.map((r) => ({
        id: r.id,
        type: r.type,
        prompt: r.prompt.length > 200 ? `${r.prompt.slice(0, 200)}…` : r.prompt,
        skill: r.skill,
        level: r.level,
        difficulty: r.difficulty,
        status: r.status as ContentStatusKey,
        tags: r.tags,
        usedIn: r._count.exercises,
      })),
    };
  }

  /* ============================== subscriptions ============================== */

  async subscriptions(q: AdminSubsQuery, now = new Date()): Promise<Paged<AdminSubscriptionRow>> {
    const where = q.scope === 'active' ? { status: { in: ['ACTIVE' as const, 'TRIALING' as const] }, currentPeriodEnd: { gt: now } } : {};
    const [total, rows] = await Promise.all([
      this.db.subscription.count({ where }),
      this.db.subscription.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
        include: { plan: { select: { key: true } }, user: { select: { email: true, profile: { select: { fullName: true } } } } },
      }),
    ]);
    return {
      total,
      page: q.page,
      pageSize: ADMIN_PAGE_SIZE,
      items: rows.map((s) => ({
        id: s.id,
        email: s.user.email,
        fullName: s.user.profile?.fullName ?? '',
        plan: s.plan.key,
        status: s.status,
        provider: s.provider,
        start: s.currentPeriodStart.toISOString(),
        end: s.currentPeriodEnd.toISOString(),
        current: (s.status === 'ACTIVE' || s.status === 'TRIALING') && s.currentPeriodEnd > now,
      })),
    };
  }

  /** Manual subscription (cash at a centre, partner deal, compensation). Always audit-logged. */
  async grantSubscription(actor: RequestUser, dto: GrantSubscriptionDto, ip?: string, now = new Date()) {
    const user = await this.db.user.findUnique({ where: { email: dto.email }, select: { id: true, status: true } });
    if (!user || user.status === 'DELETED') throw new NotFoundException({ message: 'User not found', code: 'admin.userNotFound' });
    const plan = await this.db.plan.findUniqueOrThrow({ where: { key: dto.plan } });
    const result = await this.db.$transaction(async (tx) => {
      const same = await tx.subscription.findFirst({
        where: { userId: user.id, planId: plan.id, status: 'ACTIVE', currentPeriodEnd: { gt: now } },
        orderBy: { currentPeriodEnd: 'desc' },
      });
      if (same) {
        const end = addMonths(same.currentPeriodEnd, dto.months);
        await tx.subscription.update({ where: { id: same.id }, data: { currentPeriodEnd: end } });
        return { id: same.id, end };
      }
      await tx.subscription.updateMany({
        where: { userId: user.id, status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodEnd: { gt: now } },
        data: { status: 'CANCELED', currentPeriodEnd: now },
      });
      const end = addMonths(now, dto.months);
      const s = await tx.subscription.create({
        data: { userId: user.id, planId: plan.id, status: 'ACTIVE', currentPeriodStart: now, currentPeriodEnd: end, provider: 'manual', providerRef: actor.id },
      });
      return { id: s.id, end };
    });
    this.audit.log('admin.subscription.grant', {
      actorId: actor.id,
      entityType: 'user',
      entityId: user.id,
      ip,
      metadata: { plan: dto.plan, months: dto.months, note: dto.note ?? null },
    });
    return { id: result.id, periodEnd: result.end.toISOString() };
  }

  async cancelSubscription(actor: RequestUser, id: string, ip?: string, now = new Date()) {
    const s = await this.db.subscription.findUnique({ where: { id } });
    if (!s) throw new NotFoundException({ message: 'Subscription not found', code: 'subscription.notFound' });
    if (s.status === 'CANCELED' || s.currentPeriodEnd <= now) return { status: s.status };
    await this.db.subscription.update({ where: { id }, data: { status: 'CANCELED', currentPeriodEnd: now } });
    this.audit.log('admin.subscription.cancel', { actorId: actor.id, entityType: 'user', entityId: s.userId, ip, metadata: { subscriptionId: id } });
    return { status: 'CANCELED' };
  }

  /* ============================== marketing ============================== */

  /** User ids (active accounts) matching a segment. */
  private async segmentUserIds(seg: Segment, now = new Date()): Promise<string[]> {
    const base = { status: 'ACTIVE' as const };
    if (seg.kind === 'all') return (await this.db.user.findMany({ where: base, select: { id: true } })).map((u) => u.id);
    if (seg.kind === 'level') {
      return (await this.db.user.findMany({ where: { ...base, profile: { currentLevel: seg.level } }, select: { id: true } })).map((u) => u.id);
    }
    if (seg.kind === 'inactive') {
      const since = new Date(addDays(toLocalIsoDate(now, TZ), -(seg.days - 1)));
      return (
        await this.db.user.findMany({
          where: { ...base, createdAt: { lt: new Date(now.getTime() - seg.days * DAY) }, dailyActivity: { none: { date: { gte: since }, OR: [{ minutes: { gt: 0 } }, { xp: { gt: 0 } }] } } },
          select: { id: true },
        })
      ).map((u) => u.id);
    }
    // plan
    const active = { status: { in: ['ACTIVE' as const, 'TRIALING' as const] }, currentPeriodEnd: { gt: now } };
    const users = await this.db.user.findMany({
      where: base,
      select: { id: true, subscriptions: { where: active, select: { plan: { select: { key: true } } } } },
    });
    return users
      .filter((u) => (u.subscriptions.map((s) => s.plan.key as PlanKey).sort((a, b) => PLAN_RANK[b] - PLAN_RANK[a])[0] ?? 'FREE') === seg.plan)
      .map((u) => u.id);
  }

  async previewSegment(seg: Segment) {
    return { count: (await this.segmentUserIds(seg)).length };
  }

  async broadcast(actor: RequestUser, dto: BroadcastDto, ip?: string) {
    const ids = await this.segmentUserIds(dto.segment);
    if (!ids.length) throw new BadRequestException({ message: 'Nobody matches this segment', code: 'broadcast.empty' });
    for (let i = 0; i < ids.length; i += 1000) {
      await this.db.notification.createMany({
        data: ids.slice(i, i + 1000).map((userId) => ({ userId, type: 'SYSTEM' as const, title: dto.title, body: dto.body, link: dto.link ?? null })),
      });
    }
    this.audit.log('admin.broadcast', { actorId: actor.id, entityType: 'broadcast', ip, metadata: { title: dto.title, segment: dto.segment, count: ids.length } });
    return { count: ids.length };
  }

  async broadcastHistory(): Promise<BroadcastHistoryRow[]> {
    const rows = await this.db.auditLog.findMany({
      where: { action: 'admin.broadcast' },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { actor: { select: { email: true } } },
    });
    return rows.map((r) => {
      const m = (r.metadata ?? {}) as { title?: string; segment?: Segment; count?: number };
      return { id: r.id, createdAt: r.createdAt.toISOString(), actor: r.actor?.email ?? null, title: m.title ?? '', segment: m.segment ?? { kind: 'all' }, count: m.count ?? 0 };
    });
  }

  /* ============================== system ============================== */

  async system(): Promise<SystemStatus> {
    const t0 = performance.now();
    let ok = true;
    let lastMigration: string | null = null;
    try {
      const m = await this.db.$queryRaw<{ migration_name: string }[]>`SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 1`;
      lastMigration = m[0]?.migration_name ?? null;
    } catch {
      ok = false;
    }
    const latencyMs = Math.round(performance.now() - t0);
    const [users, courses, lessons, questions, books, payments, notifications, auditLogs] = await Promise.all([
      this.db.user.count(),
      this.db.course.count(),
      this.db.lesson.count(),
      this.db.question.count(),
      this.db.book.count(),
      this.db.payment.count(),
      this.db.notification.count(),
      this.db.auditLog.count(),
    ]);
    const providers = this.billing.providers();
    return {
      api: {
        version: (process.env.RAILWAY_GIT_COMMIT_SHA ?? 'local').slice(0, 7),
        env: env().NODE_ENV,
        node: process.version,
        uptimeSec: Math.round(process.uptime()),
        startedAt: STARTED_AT.toISOString(),
      },
      db: { ok, latencyMs, lastMigration },
      // Only whether a key is configured, never the key itself.
      integrations: { payme: providers.payme, click: providers.click, ai: !!process.env.ANTHROPIC_API_KEY, telegram: !!process.env.TELEGRAM_BOT_TOKEN },
      counts: { users, courses, lessons, questions, books, payments, notifications, auditLogs },
    };
  }
}
