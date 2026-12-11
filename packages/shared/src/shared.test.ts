import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStreak, addDays } from './streak';
import { registerSchema, loginSchema } from './auth';
import { scheduleReview, INITIAL_SRS_STATE } from './srs';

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
