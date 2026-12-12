import { addDays } from './streak';

/* ------------------------------------------------------------------ */
/* XP level                                                            */
/* ------------------------------------------------------------------ */

/** XP needed to go from `level` to `level + 1`: 100, 150, 200, … */
export const xpForLevel = (level: number) => 100 + 50 * (level - 1);

export function xpLevel(totalXp: number) {
  let level = 1;
  let rest = Math.max(0, Math.floor(totalXp));
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level++;
  }
  return { level, xpInLevel: rest, xpForNext: xpForLevel(level), totalXp: Math.max(0, Math.floor(totalXp)) };
}

/* ------------------------------------------------------------------ */
/* Streak freezes                                                      */
/* ------------------------------------------------------------------ */

export const STREAK_FREEZE_PRICE = 50;
export const MAX_STREAK_FREEZES = 2;

/**
 * Which missed days to cover with freezes (applied automatically, oldest first).
 * Only a gap that ends yesterday and fits the inventory is bridged; a longer gap means the streak is lost
 * and no freeze is wasted.
 */
export function planFreezes(activeDates: string[], frozenDates: string[], today: string, available: number): string[] {
  if (available <= 0) return [];
  const active = new Set(activeDates);
  const covered = new Set([...activeDates, ...frozenDates]);
  const yesterday = addDays(today, -1);
  if (covered.has(yesterday)) return [];
  const lastActive = [...active].filter((d) => d < today).sort().pop();
  if (!lastActive) return [];
  const missed: string[] = [];
  for (let d = addDays(lastActive, 1); d < today; d = addDays(d, 1)) if (!covered.has(d)) missed.push(d);
  return missed.length > 0 && missed.length <= available ? missed : [];
}

/* ------------------------------------------------------------------ */
/* Daily missions & weekly challenge (progress comes from real study) */
/* ------------------------------------------------------------------ */

export type MissionKey = 'lessons' | 'xp' | 'minutes' | 'perfect';
export interface MissionDef {
  key: MissionKey;
  target: number;
  coins: number;
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Three missions per day, the same for everyone on that date (targets rotate). */
export function dailyMissions(date: string, dailyGoalMinutes: number): MissionDef[] {
  const h = seed(date);
  return [
    { key: 'lessons', target: 1 + (h % 2), coins: 10 },
    { key: 'xp', target: [30, 50, 80][h % 3]!, coins: 10 },
    h % 2 === 0 ? { key: 'minutes', target: Math.min(60, Math.max(10, dailyGoalMinutes)), coins: 15 } : { key: 'perfect', target: 1, coins: 15 },
  ];
}

export type ChallengeKey = 'week_xp' | 'week_lessons' | 'week_days';
export interface ChallengeDef {
  key: ChallengeKey;
  target: number;
  coins: number;
}

export function weeklyChallenge(weekStart: string): ChallengeDef {
  const options: ChallengeDef[] = [
    { key: 'week_xp', target: 300, coins: 60 },
    { key: 'week_lessons', target: 10, coins: 60 },
    { key: 'week_days', target: 5, coins: 60 },
  ];
  return options[seed(weekStart) % options.length]!;
}

/** Monday of the week containing `isoDate`. */
export function weekStartOf(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return addDays(isoDate, -((dow + 6) % 7));
}

/* ------------------------------------------------------------------ */
/* Weekly league                                                       */
/* ------------------------------------------------------------------ */

export const LEAGUE_TIERS = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'] as const;
export type LeagueTier = (typeof LEAGUE_TIERS)[number];
export const LEAGUE_GROUP_SIZE = 30;
export const LEAGUE_TIMEZONE = 'Asia/Tashkent';
export const LEAGUE_PRIZES = [100, 60, 40] as const;

export function leagueZones(groupSize: number, tier: LeagueTier) {
  const promote = tier === 'DIAMOND' ? 0 : Math.min(7, Math.max(1, Math.floor(groupSize / 3)));
  const demote = tier === 'BRONZE' || groupSize < 10 ? 0 : 5;
  return { promote, demote };
}

/** Tier for next week from the final rank (1-based). */
export function settleLeague(rank: number, groupSize: number, tier: LeagueTier): LeagueTier {
  const { promote, demote } = leagueZones(groupSize, tier);
  const i = LEAGUE_TIERS.indexOf(tier);
  if (rank <= promote) return LEAGUE_TIERS[Math.min(i + 1, LEAGUE_TIERS.length - 1)]!;
  if (demote && rank > groupSize - demote) return LEAGUE_TIERS[Math.max(i - 1, 0)]!;
  return tier;
}

export const leaguePrize = (rank: number) => LEAGUE_PRIZES[rank - 1] ?? 0;

/* ------------------------------------------------------------------ */
/* API shapes                                                          */
/* ------------------------------------------------------------------ */

export interface MissionView extends MissionDef {
  progress: number;
  claimed: boolean;
}
export interface ChallengeView extends ChallengeDef {
  progress: number;
  claimed: boolean;
  weekStart: string;
  endsAt: string;
}
export interface AchievementView {
  key: string;
  title: string;
  icon: string;
  coinReward: number;
  earnedAt: string | null;
  progress: number;
  target: number;
}
export interface GamificationSummary {
  level: ReturnType<typeof xpLevel>;
  coins: number;
  streak: { current: number; longest: number; studiedToday: boolean; freezes: number; frozenDates: string[] };
  missions: MissionView[];
  challenge: ChallengeView;
  achievements: AchievementView[];
  newlyEarned: string[];
  leagueTier: LeagueTier;
}
export interface LeagueStanding {
  rank: number;
  name: string;
  xp: number;
  isMe: boolean;
}
export interface LeagueView {
  tier: LeagueTier;
  weekStart: string;
  endsAt: string;
  joined: boolean;
  zones: { promote: number; demote: number };
  standings: LeagueStanding[];
  lastWeek: { rank: number; xp: number; oldTier: LeagueTier; newTier: LeagueTier; coins: number } | null;
}
