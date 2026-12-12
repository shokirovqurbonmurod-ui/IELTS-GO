import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStreak, addDays } from './streak';
import { registerSchema, loginSchema } from './auth';
import { scheduleReview, INITIAL_SRS_STATE } from './srs';
import { computeUnlocks, countWords, normalizeAnswer } from './curriculum';
import { estimatePlacement, nextPlacementLevel, onboardingSchema } from './placement';
import type { CefrLevel } from './constants';
import { createBookSchema, sniffImageMime } from './books';
import { dailyMissions, leagueZones, planFreezes, settleLeague, weekStartOf, xpLevel } from './gamification';
import { addMonths, orderAmountUzs } from './plans';

test('addDays crosses month boundaries', () => {
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('streak counts consecutive days ending today', () => {
  const r = computeStreak(
    [
      { date: '2026-12-09', minutes: 10 },
      { date: '2026-12-10', minutes: 5 },
      { date: '2026-12-11', minutes: 15 },
    ],
    '2026-12-11',
  );
  assert.deepEqual(r, { current: 3, longest: 3, studiedToday: true });
});

test('streak is kept when today not yet studied, broken after a gap', () => {
  assert.equal(computeStreak([{ date: '2026-12-10', minutes: 5 }], '2026-12-11').current, 1);
  assert.equal(computeStreak([{ date: '2026-12-09', minutes: 5 }], '2026-12-11').current, 0);
});

test('zero-minute days do not count (no reward for empty activity)', () => {
  assert.equal(computeStreak([{ date: '2026-12-11', minutes: 0 }], '2026-12-11').current, 0);
});

test('register schema normalizes email and rejects weak passwords', () => {
  const ok = registerSchema.parse({ fullName: ' Ali Valiyev ', email: ' Ali@Example.COM ', password: 'secret123' });
  assert.equal(ok.email, 'ali@example.com');
  assert.equal(ok.fullName, 'Ali Valiyev');
  assert.equal(ok.locale, 'uz');
  assert.equal(registerSchema.safeParse({ fullName: 'Ali', email: 'a@b.co', password: 'short' }).success, false);
  assert.equal(registerSchema.safeParse({ fullName: 'Ali', email: 'a@b.co', password: 'onlyletters' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success, false);
});

test('SRS intervals grow on success and reset on failure', () => {
  let s = scheduleReview(INITIAL_SRS_STATE, 2);
  assert.equal(s.intervalDays, 1);
  s = scheduleReview(s, 2);
  assert.equal(s.intervalDays, 6);
  s = scheduleReview(s, 2);
  assert.ok(s.intervalDays >= 14);
  const failed = scheduleReview(s, 0);
  assert.equal(failed.repetitions, 0);
  assert.equal(failed.intervalDays, 1);
  assert.ok(failed.easeFactor < s.easeFactor);
});

import { monthlyPrice } from './plans';
test('plan prices apply period discounts', () => {
  assert.equal(monthlyPrice('PRO', 1), 149_000);
  assert.equal(monthlyPrice('PRO', 3), 134_000);
  assert.equal(monthlyPrice('IELTS_PRO', 12), 187_000);
  assert.equal(monthlyPrice('FREE', 12), 0);
});

const pb = (level: CefrLevel, correct: number) => ({ level, correct, total: 6 });

test('placement starts at A1 and stops at the first failed block', () => {
  assert.equal(nextPlacementLevel([]), 'A1');
  assert.equal(nextPlacementLevel([pb('A1', 4)]), 'A2');
  assert.equal(nextPlacementLevel([pb('A1', 6), pb('A2', 3)]), null);
  assert.equal(nextPlacementLevel([pb('A1', 6), pb('A2', 6), pb('B1', 5), pb('B2', 4), pb('C1', 6)]), null);
});

test('placement estimates the highest consecutively passed level', () => {
  assert.deepEqual(estimatePlacement([pb('A1', 2)]), { level: 'A1', starter: true, nextLevelProgressPct: 33, correct: 2, total: 6 });
  assert.deepEqual(estimatePlacement([pb('A1', 5), pb('A2', 4), pb('B1', 3)]), { level: 'A2', starter: false, nextLevelProgressPct: 50, correct: 12, total: 18 });
  assert.equal(estimatePlacement([pb('A1', 6), pb('A2', 6), pb('B1', 6), pb('B2', 6), pb('C1', 4)]).nextLevelProgressPct, 100);
});

test('onboarding validation: IELTS needs a band, daily words 10..100', () => {
  const base = { goal: 'GENERAL', targetLevel: 'B2', dailyWordGoal: 50, dailyGoalMinutes: 20 };
  assert.equal(onboardingSchema.safeParse(base).success, true);
  assert.equal(onboardingSchema.safeParse({ ...base, goal: 'IELTS' }).success, false);
  assert.equal(onboardingSchema.safeParse({ ...base, goal: 'IELTS', targetIeltsBand: 7 }).success, true);
  assert.equal(onboardingSchema.safeParse({ ...base, dailyWordGoal: 5 }).success, false);
  assert.equal(onboardingSchema.safeParse({ ...base, dailyWordGoal: 101 }).success, false);
});

test('curriculum unlocks: sequential lessons, next unit after the unit test', () => {
  const units = [
    { id: 'u1', lessons: [ { id: 'a', isUnitTest: false, completed: true }, { id: 'b', isUnitTest: false, completed: false }, { id: 't1', isUnitTest: true, completed: false } ] },
    { id: 'u2', lessons: [ { id: 'c', isUnitTest: false, completed: false } ] },
  ];
  const r = computeUnlocks(true, units);
  assert.equal(r.lessonLocked.get('a'), false);
  assert.equal(r.lessonLocked.get('b'), false);
  assert.equal(r.lessonLocked.get('t1'), true);
  assert.equal(r.unitState.get('u2')!.locked, true);
  units[0]!.lessons[1]!.completed = true;
  units[0]!.lessons[2]!.completed = true;
  const r2 = computeUnlocks(true, units);
  assert.deepEqual(r2.unitState.get('u1'), { locked: false, passed: true });
  assert.equal(r2.unitState.get('u2')!.locked, false);
  assert.equal(r2.lessonLocked.get('c'), false);
  assert.equal(computeUnlocks(false, units).lessonLocked.get('a'), true);
});

test('answer normalisation and word count', () => {
  assert.equal(normalizeAnswer('  I’M   From Tashkent. '), "i'm from tashkent");
  assert.equal(normalizeAnswer('Are'), 'are');
  assert.equal(countWords('My name is Aziz. I am 16 — and I like football!'), 11);
});

test('books: only ORIGINAL or LICENSED (with reference) and confirmed rights are accepted', () => {
  const base = { title: 'IELTS GO Elementary', category: 'STUDENT_BOOK', level: 'A1', rightsConfirmed: true } as const;
  assert.equal(createBookSchema.safeParse({ ...base, licenseStatus: 'ORIGINAL' }).success, true);
  assert.equal(createBookSchema.safeParse({ ...base, licenseStatus: 'LICENSED' }).success, false);
  assert.equal(createBookSchema.safeParse({ ...base, licenseStatus: 'LICENSED', licenseReference: 'OUP-2026-17' }).success, true);
  assert.equal(createBookSchema.safeParse({ ...base, licenseStatus: 'REFERENCE_ONLY' }).success, false);
  assert.equal(createBookSchema.safeParse({ ...base, licenseStatus: 'ORIGINAL', rightsConfirmed: false }).success, false);
  assert.equal(sniffImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(sniffImageMime(new TextEncoder().encode('%PDF-1.7 xxxx')), null);
});

test('gamification: XP levels', () => {
  assert.deepEqual(xpLevel(0), { level: 1, xpInLevel: 0, xpForNext: 100, totalXp: 0 });
  assert.equal(xpLevel(99).level, 1);
  assert.equal(xpLevel(100).level, 2);
  assert.deepEqual(xpLevel(260), { level: 3, xpInLevel: 10, xpForNext: 200, totalXp: 260 });
});

test('gamification: streak freezes bridge a short gap only', () => {
  // studied 1st–3rd, missed 4th, today is 5th → freeze the 4th
  assert.deepEqual(planFreezes(['2026-12-01', '2026-12-02', '2026-12-03'], [], '2026-12-05', 1), ['2026-12-04']);
  // two missed days but only one freeze → nothing is wasted
  assert.deepEqual(planFreezes(['2026-12-01', '2026-12-02'], [], '2026-12-05', 1), []);
  assert.deepEqual(planFreezes(['2026-12-01', '2026-12-02'], [], '2026-12-05', 2), ['2026-12-03', '2026-12-04']);
  // studied yesterday → nothing to freeze
  assert.deepEqual(planFreezes(['2026-12-04'], [], '2026-12-05', 2), []);
  // the frozen day keeps the streak but does not add to it
  const s = computeStreak([{ date: '2026-12-02', minutes: 5 }, { date: '2026-12-03', minutes: 5 }, { date: '2026-12-05', minutes: 5 }], '2026-12-05', 1, ['2026-12-04']);
  assert.equal(s.current, 3);
  assert.equal(computeStreak([{ date: '2026-12-03', minutes: 5 }, { date: '2026-12-05', minutes: 5 }], '2026-12-05').current, 1);
});

test('gamification: missions, weeks and league zones', () => {
  const m = dailyMissions('2026-12-12', 20);
  assert.equal(m.length, 3);
  assert.deepEqual(dailyMissions('2026-12-12', 20), m, 'same missions for the same day');
  assert.equal(weekStartOf('2026-12-12'), '2026-12-07'); // Saturday → Monday
  assert.equal(weekStartOf('2026-12-07'), '2026-12-07');
  assert.equal(weekStartOf('2026-12-13'), '2026-12-07'); // Sunday
  assert.deepEqual(leagueZones(30, 'SILVER'), { promote: 7, demote: 5 });
  assert.deepEqual(leagueZones(30, 'BRONZE').demote, 0);
  assert.equal(settleLeague(1, 30, 'BRONZE'), 'SILVER');
  assert.equal(settleLeague(30, 30, 'GOLD'), 'SILVER');
  assert.equal(settleLeague(15, 30, 'GOLD'), 'GOLD');
  assert.equal(settleLeague(1, 30, 'DIAMOND'), 'DIAMOND');
  assert.equal(settleLeague(2, 3, 'BRONZE'), 'BRONZE'); // small group: only the winner moves up
});

test('billing: order amounts and month arithmetic', () => {
  assert.equal(orderAmountUzs('BASIC', 1), 79_000);
  assert.equal(orderAmountUzs('PRO', 3), 3 * 134_000); // 10% off, rounded per month
  assert.equal(orderAmountUzs('PRO', 1, 20), 119_000);
  assert.equal(orderAmountUzs('BASIC', 1, 100), 8_000); // promo is capped at 90%
  assert.equal(addMonths(new Date('2026-01-31T10:00:00Z'), 1).toISOString(), '2026-02-28T10:00:00.000Z');
  assert.equal(addMonths(new Date('2026-12-12T00:00:00Z'), 12).toISOString(), '2027-12-12T00:00:00.000Z');
});

test('nextSrs: statuses, lapses and mastery', async () => {
  const { nextSrs } = await import('./study');
  let s = { repetitions: 0, intervalDays: 0, easeFactor: 2.5, lapses: 0 };
  const a = nextSrs(s, 'good');
  assert.equal(a.status, 'LEARNING');
  assert.equal(a.intervalDays, 1);
  const b = nextSrs(a, 'good');
  assert.equal(b.status, 'REVIEW');
  assert.equal(b.intervalDays, 6);
  const c0 = nextSrs(b, 'easy');
  assert.equal(c0.status, 'REVIEW');
  const c = nextSrs(c0, 'good');
  assert.equal(c.status, 'MASTERED');
  const d = nextSrs(c, 'again');
  assert.equal(d.status, 'LEARNING');
  assert.equal(d.lapses, 1);
  assert.equal(d.repetitions, 0);
  s = d;
  for (let i = 0; i < 20; i++) s = nextSrs(s, 'easy');
  assert.ok(s.intervalDays <= 365);
});

test('speakingMetrics: words, pace, variety, fillers', async () => {
  const { speakingMetrics } = await import('./ai');
  const m = speakingMetrics("Um, I live in Tashkent. It's a big, beautiful city and I like it, you know.", 30);
  assert.equal(m.words, 16);
  assert.equal(m.wpm, 32);
  assert.equal(m.sentences, 2);
  assert.equal(m.fillers, 2); // um, you know ('like' as a verb is not a filler)
  assert.equal(m.longWords, 2); // tashkent, beautiful
  assert.ok(m.variety > 0.8 && m.variety <= 1);
  assert.deepEqual(speakingMetrics('', 10), { words: 0, wpm: 0, uniqueWords: 0, variety: 0, sentences: 0, avgSentence: 0, fillers: 0, longWords: 0 });
});

test('writingMetrics: words, paragraphs, linkers', async () => {
  const { writingMetrics, feedbackReviewSchema: reviewSchema } = await import('./writing');
  const m = writingMetrics('Some people prefer cities. However, others like villages.\n\nIn conclusion, both have benefits, for example clean air.');
  assert.equal(m.words, 17);
  assert.equal(m.sentences, 3);
  assert.equal(m.paragraphs, 2);
  assert.equal(m.linkers, 3); // however, in conclusion, for example
  assert.deepEqual(writingMetrics('').words, 0);
  assert.equal(reviewSchema.safeParse({ status: 'ADJUSTED' }).success, false);
  assert.equal(reviewSchema.safeParse({ status: 'ADJUSTED', adjustedScore: 6.5 }).success, true);
  assert.equal(reviewSchema.safeParse({ status: 'ADJUSTED', adjustedScore: 6.3 }).success, false);
  assert.equal(reviewSchema.safeParse({ status: 'APPROVED' }).success, true);
});
