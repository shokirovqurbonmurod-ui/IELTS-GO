import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  LEAGUE_GROUP_SIZE,
  LEAGUE_TIERS,
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_PRICE,
  addDays,
  computeStreak,
  dailyMissions,
  leaguePrize,
  leagueZones,
  planFreezes,
  settleLeague,
  toLocalIsoDate,
  weekStartOf,
  weeklyChallenge,
  xpLevel,
  type AchievementView,
  type ChallengeView,
  type GamificationSummary,
  type LeagueStanding,
  type LeagueTier,
  type LeagueView,
  type MissionKey,
  type MissionView,
} from '@ea/shared';
import { Prisma } from '@ea/database';
import { PrismaService } from '../prisma/prisma.service.js';

type Tx = Prisma.TransactionClient;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** League weeks follow Asia/Tashkent (UTC+5, no DST). */
const tashkentStart = (isoDate: string) => new Date(`${isoDate}T00:00:00+05:00`);
const shortName = (full: string) => {
  const [first, ...rest] = full.trim().split(/\s+/);
  const last = rest.pop();
  return last ? `${first} ${last[0]!.toUpperCase()}.` : (first ?? '—');
};
const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

interface Criteria {
  type: string;
  count?: number;
  days?: number;
  tier?: LeagueTier;
}

@Injectable()
export class GamificationService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.client;
  }

  /** Serialises coin/freeze/achievement changes per learner. */
  private lock(tx: Tx, key: string) {
    return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
  }

  private async balance(tx: Tx | PrismaService['client'], userId: string) {
    const r = await tx.coinTransaction.aggregate({ where: { userId }, _sum: { amount: true } });
    return r._sum.amount ?? 0;
  }

  private async profile(userId: string) {
    const p = await this.db.profile.findUnique({ where: { userId } });
    if (!p) throw new NotFoundException({ message: 'Profile not found', code: 'profile.notFound' });
    return p;
  }

  /* ------------------------------------------------------------------ */
  /* Sync: apply streak freezes and award achievements (idempotent)      */
  /* ------------------------------------------------------------------ */

  async sync(userId: string, now = new Date()): Promise<string[]> {
    const profile = await this.profile(userId);
    const today = toLocalIsoDate(now, profile.timezone);
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, `gam:${userId}`);

      // 1) Streak freezes for missed days
      const fresh = await tx.profile.findUniqueOrThrow({ where: { userId }, select: { streakFreezes: true } });
      if (fresh.streakFreezes > 0) {
        const since = day(addDays(today, -40));
        const [act, frz] = await Promise.all([
          tx.dailyActivity.findMany({ where: { userId, date: { gte: since }, minutes: { gte: 1 } }, select: { date: true } }),
          tx.streakFreezeUse.findMany({ where: { userId, date: { gte: since } }, select: { date: true } }),
        ]);
        const plan = planFreezes(act.map((a) => iso(a.date)), frz.map((f) => iso(f.date)), today, fresh.streakFreezes);
        if (plan.length) {
          await tx.streakFreezeUse.createMany({ data: plan.map((d) => ({ userId, date: day(d) })), skipDuplicates: true });
          await tx.profile.update({ where: { userId }, data: { streakFreezes: { decrement: plan.length } } });
        }
      }

      // 2) Achievements
      const [all, earned] = await Promise.all([
        tx.achievement.findMany({ where: { isActive: true } }),
        tx.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
      ]);
      const have = new Set(earned.map((e) => e.achievementId));
      const pending = all.filter((a) => !have.has(a.id));
      if (!pending.length) return [];
      const metrics = await this.metrics(tx, userId, today, profile.timezone);
      const newly: string[] = [];
      for (const a of pending) {
        const { value, target } = this.measure(a.criteria as unknown as Criteria, metrics);
        if (value < target) continue;
        await tx.userAchievement.create({ data: { userId, achievementId: a.id } });
        if (a.coinReward > 0) {
          await tx.coinTransaction.create({ data: { userId, amount: a.coinReward, reason: 'ACHIEVEMENT', sourceKey: `achievement:${a.key}` } });
        }
        newly.push(a.key);
      }
      return newly;
    });
  }

  private async metrics(tx: Tx | PrismaService['client'], userId: string, today: string, _tz: string) {
    const [lessons, unitTests, courses, words, perfect, xp, profile, act, frz] = await Promise.all([
      tx.lessonProgress.count({ where: { userId, completedAt: { not: null } } }),
      tx.lessonProgress.count({ where: { userId, completedAt: { not: null }, lesson: { type: 'REVIEW' } } }),
      tx.enrollment.count({ where: { userId, completedAt: { not: null } } }),
      tx.studentWord.count({ where: { userId, status: 'MASTERED' } }),
      tx.exerciseAttempt.findMany({ where: { userId, scorePct: { gte: 100 } }, distinct: ['exerciseId'], select: { exerciseId: true } }),
      tx.xpEvent.aggregate({ where: { userId }, _sum: { amount: true } }),
      tx.profile.findUniqueOrThrow({ where: { userId }, select: { placementCompletedAt: true, leagueTier: true } }),
      tx.dailyActivity.findMany({ where: { userId, date: { gte: day(addDays(today, -400)) } }, select: { date: true, minutes: true } }),
      tx.streakFreezeUse.findMany({ where: { userId }, select: { date: true } }),
    ]);
    const streak = computeStreak(act.map((a) => ({ date: iso(a.date), minutes: a.minutes })), today, 1, frz.map((f) => iso(f.date)));
    return {
      lessons_completed: lessons,
      unit_tests_passed: unitTests,
      courses_completed: courses,
      words_mastered: words,
      perfect_exercises: perfect.length,
      xp_total: xp._sum.amount ?? 0,
      placement: profile.placementCompletedAt ? 1 : 0,
      streak: streak.longest,
      league_tier: LEAGUE_TIERS.indexOf(profile.leagueTier),
    };
  }

  private measure(c: Criteria, m: Awaited<ReturnType<GamificationService['metrics']>>) {
    switch (c.type) {
      case 'streak':
        return { value: m.streak, target: c.days ?? 1 };
      case 'league_tier':
        return { value: m.league_tier, target: LEAGUE_TIERS.indexOf(c.tier ?? 'SILVER') };
      default:
        return { value: (m as Record<string, number>)[c.type] ?? 0, target: c.count ?? 1 };
    }
  }

  /* ------------------------------------------------------------------ */
  /* Summary                                                             */
  /* ------------------------------------------------------------------ */

  async summary(userId: string, now = new Date()): Promise<GamificationSummary> {
    const newlyEarned = await this.sync(userId, now);
    const profile = await this.profile(userId);
    const today = toLocalIsoDate(now, profile.timezone);
    const weekStart = weekStartOf(today);

    const [metrics, coins, todayRow, weekRows, attempts, claims, achievements, earned, frz] = await Promise.all([
      this.metrics(this.db, userId, today, profile.timezone),
      this.balance(this.db, userId),
      this.db.dailyActivity.findUnique({ where: { userId_date: { userId, date: day(today) } } }),
      this.db.dailyActivity.findMany({ where: { userId, date: { gte: day(weekStart), lte: day(addDays(weekStart, 6)) } } }),
      this.db.exerciseAttempt.findMany({
        where: { userId, scorePct: { gte: 100 }, createdAt: { gte: new Date(now.getTime() - 48 * 3600_000) } },
        select: { createdAt: true },
      }),
      this.db.coinTransaction.findMany({
        where: { userId, sourceKey: { in: [...['lessons', 'xp', 'minutes', 'perfect'].map((k) => `mission:${today}:${k}`), `challenge:${weekStart}`] } },
        select: { sourceKey: true },
      }),
      this.db.achievement.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
      this.db.userAchievement.findMany({ where: { userId } }),
      this.db.streakFreezeUse.findMany({ where: { userId, date: { gte: day(addDays(today, -400)) } }, select: { date: true } }),
    ]);
    const claimed = new Set(claims.map((c) => c.sourceKey));
    const perfectToday = attempts.filter((a) => toLocalIsoDate(a.createdAt, profile.timezone) === today).length;
    const progressOf: Record<MissionKey, number> = {
      lessons: todayRow?.lessonsCompleted ?? 0,
      xp: todayRow?.xp ?? 0,
      minutes: todayRow?.minutes ?? 0,
      perfect: perfectToday,
    };
    const missions: MissionView[] = dailyMissions(today, profile.dailyGoalMinutes).map((m) => ({
      ...m,
      progress: Math.min(m.target, progressOf[m.key]),
      claimed: claimed.has(`mission:${today}:${m.key}`),
    }));

    const ch = weeklyChallenge(weekStart);
    const weekProgress = {
      week_xp: weekRows.reduce((s, r) => s + r.xp, 0),
      week_lessons: weekRows.reduce((s, r) => s + r.lessonsCompleted, 0),
      week_days: weekRows.filter((r) => r.minutes >= 1).length,
    }[ch.key];
    const challenge: ChallengeView = {
      ...ch,
      progress: Math.min(ch.target, weekProgress),
      claimed: claimed.has(`challenge:${weekStart}`),
      weekStart,
      endsAt: new Date(`${addDays(weekStart, 7)}T00:00:00Z`).toISOString(),
    };

    const earnedAt = new Map(earned.map((e) => [e.achievementId, e.earnedAt.toISOString()]));
    const views: AchievementView[] = achievements.map((a) => {
      const { value, target } = this.measure(a.criteria as unknown as Criteria, metrics);
      return { key: a.key, title: a.title, icon: a.icon, coinReward: a.coinReward, earnedAt: earnedAt.get(a.id) ?? null, progress: Math.min(value, target), target };
    });

    const act = await this.db.dailyActivity.findMany({ where: { userId, date: { gte: day(addDays(today, -400)) } }, select: { date: true, minutes: true } });
    const frozenDates = frz.map((f) => iso(f.date));
    const streak = computeStreak(act.map((a) => ({ date: iso(a.date), minutes: a.minutes })), today, 1, frozenDates);

    return {
      level: xpLevel(metrics.xp_total),
      coins,
      streak: { ...streak, freezes: profile.streakFreezes, frozenDates: frozenDates.filter((d) => d >= addDays(today, -30)) },
      missions,
      challenge,
      achievements: views,
      newlyEarned,
      leagueTier: profile.leagueTier,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Claims & shop                                                       */
  /* ------------------------------------------------------------------ */

  async claimMission(userId: string, key: string, now = new Date()) {
    const s = await this.summary(userId, now);
    const m = s.missions.find((x) => x.key === key);
    if (!m) throw new NotFoundException({ message: 'Mission not found', code: 'mission.notFound' });
    if (m.progress < m.target) throw new ConflictException({ message: 'Mission not complete', code: 'mission.notComplete' });
    const profile = await this.profile(userId);
    const today = toLocalIsoDate(now, profile.timezone);
    await this.grant(userId, m.coins, 'DAILY_MISSION', `mission:${today}:${m.key}`);
    return { coins: await this.balance(this.db, userId), awarded: m.coins };
  }

  async claimChallenge(userId: string, now = new Date()) {
    const s = await this.summary(userId, now);
    if (s.challenge.progress < s.challenge.target) throw new ConflictException({ message: 'Challenge not complete', code: 'mission.notComplete' });
    await this.grant(userId, s.challenge.coins, 'WEEKLY_CHALLENGE', `challenge:${s.challenge.weekStart}`);
    return { coins: await this.balance(this.db, userId), awarded: s.challenge.coins };
  }

  private async grant(userId: string, amount: number, reason: 'DAILY_MISSION' | 'WEEKLY_CHALLENGE', sourceKey: string) {
    try {
      await this.db.coinTransaction.create({ data: { userId, amount, reason, sourceKey } });
    } catch (e) {
      if (isUnique(e)) throw new ConflictException({ message: 'Already claimed', code: 'mission.claimed' });
      throw e;
    }
  }

  async buyStreakFreeze(userId: string) {
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, `gam:${userId}`);
      const p = await tx.profile.findUniqueOrThrow({ where: { userId }, select: { streakFreezes: true } });
      if (p.streakFreezes >= MAX_STREAK_FREEZES) throw new ConflictException({ message: 'Inventory full', code: 'shop.freezeFull' });
      const coins = await this.balance(tx, userId);
      if (coins < STREAK_FREEZE_PRICE) throw new ConflictException({ message: 'Not enough coins', code: 'shop.notEnoughCoins' });
      await tx.coinTransaction.create({
        data: { userId, amount: -STREAK_FREEZE_PRICE, reason: 'STREAK_FREEZE_PURCHASE', sourceKey: `freeze:${Date.now()}:${Math.random().toString(36).slice(2, 8)}` },
      });
      const updated = await tx.profile.update({ where: { userId }, data: { streakFreezes: { increment: 1 } }, select: { streakFreezes: true } });
      return { coins: coins - STREAK_FREEZE_PRICE, freezes: updated.streakFreezes };
    });
  }

  /* ------------------------------------------------------------------ */
  /* Weekly league                                                       */
  /* ------------------------------------------------------------------ */

  private async weekXp(userIds: string[], weekStart: string) {
    if (!userIds.length) return new Map<string, number>();
    const rows = await this.db.xpEvent.groupBy({
      by: ['userId'],
      where: { userId: { in: userIds }, createdAt: { gte: tashkentStart(weekStart), lt: tashkentStart(addDays(weekStart, 7)) } },
      _sum: { amount: true },
    });
    return new Map(rows.map((r) => [r.userId, r._sum.amount ?? 0]));
  }

  private async standings(groupId: string, weekStart: string, me: string): Promise<LeagueStanding[]> {
    const members = await this.db.leagueMember.findMany({ where: { groupId }, include: { user: { select: { profile: { select: { fullName: true } } } } } });
    const xp = await this.weekXp(members.map((m) => m.userId), weekStart);
    return members
      .map((m) => ({ userId: m.userId, joinedAt: m.joinedAt.getTime(), name: shortName(m.user.profile?.fullName ?? '—'), xp: xp.get(m.userId) ?? 0 }))
      .sort((a, b) => b.xp - a.xp || a.joinedAt - b.joinedAt)
      .map((m, i) => ({ rank: i + 1, name: m.name, xp: m.xp, isMe: m.userId === me }));
  }

  /** Settles finished weeks for this learner (rank → new tier, prize coins). Idempotent. */
  private async settle(userId: string, currentWeek: string) {
    const open = await this.db.leagueMember.findMany({
      where: { userId, settledAt: null, weekStart: { lt: day(currentWeek) } },
      include: { group: true },
      orderBy: { weekStart: 'asc' },
    });
    for (const m of open) {
      const week = iso(m.weekStart);
      const table = await this.standings(m.groupId, week, userId);
      const mine = table.find((r) => r.isMe)!;
      const newTier = settleLeague(mine.rank, table.length, m.group.tier as LeagueTier);
      const prize = leaguePrize(mine.rank);
      await this.db.$transaction(async (tx) => {
        await this.lock(tx, `gam:${userId}`);
        const updated = await tx.leagueMember.updateMany({
          where: { groupId: m.groupId, userId, settledAt: null },
          data: { finalRank: mine.rank, finalXp: mine.xp, newTier, settledAt: new Date() },
        });
        if (!updated.count) return;
        await tx.profile.update({ where: { userId }, data: { leagueTier: newTier } });
        if (prize > 0) {
          await tx.coinTransaction.createMany({ data: [{ userId, amount: prize, reason: 'LEAGUE_REWARD', sourceKey: `league:${week}` }], skipDuplicates: true });
        }
      });
    }
  }

  async league(userId: string, now = new Date()): Promise<LeagueView> {
    const weekStart = weekStartOf(toLocalIsoDate(now, 'Asia/Tashkent'));
    await this.settle(userId, weekStart);
    const profile = await this.profile(userId);
    const tier = profile.leagueTier as LeagueTier;

    let member = await this.db.leagueMember.findUnique({ where: { userId_weekStart: { userId, weekStart: day(weekStart) } }, include: { group: true } });
    if (!member) {
      // Join this week's league with the first XP of the week.
      const myXp = (await this.weekXp([userId], weekStart)).get(userId) ?? 0;
      if (myXp > 0) {
        await this.db.$transaction(async (tx) => {
          await this.lock(tx, `league:${weekStart}:${tier}`);
          const exists = await tx.leagueMember.findUnique({ where: { userId_weekStart: { userId, weekStart: day(weekStart) } } });
          if (exists) return;
          const groups = await tx.leagueGroup.findMany({
            where: { weekStart: day(weekStart), tier },
            include: { _count: { select: { members: true } } },
            orderBy: { createdAt: 'asc' },
          });
          const open = groups.find((g) => g._count.members < LEAGUE_GROUP_SIZE);
          const group = open ?? (await tx.leagueGroup.create({ data: { weekStart: day(weekStart), tier } }));
          await tx.leagueMember.create({ data: { groupId: group.id, userId, weekStart: day(weekStart) } });
        });
        member = await this.db.leagueMember.findUnique({ where: { userId_weekStart: { userId, weekStart: day(weekStart) } }, include: { group: true } });
      }
    }

    const standings = member ? await this.standings(member.groupId, weekStart, userId) : [];
    const groupTier = (member?.group.tier as LeagueTier | undefined) ?? tier;
    const last = await this.db.leagueMember.findFirst({
      where: { userId, weekStart: day(addDays(weekStart, -7)), settledAt: { not: null } },
      include: { group: true },
    });
    return {
      tier: groupTier,
      weekStart,
      endsAt: tashkentStart(addDays(weekStart, 7)).toISOString(),
      joined: !!member,
      zones: leagueZones(Math.max(standings.length, 1), groupTier),
      standings,
      lastWeek:
        last && last.finalRank != null
          ? {
              rank: last.finalRank,
              xp: last.finalXp ?? 0,
              oldTier: last.group.tier as LeagueTier,
              newTier: (last.newTier ?? last.group.tier) as LeagueTier,
              coins: leaguePrize(last.finalRank),
            }
          : null,
    };
  }

  /** Validates a mission key from the URL. */
  static missionKey(key: string): MissionKey {
    if (!['lessons', 'xp', 'minutes', 'perfect'].includes(key)) throw new BadRequestException({ message: 'Unknown mission', code: 'mission.notFound' });
    return key as MissionKey;
  }
}
