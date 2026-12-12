'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

type Result = { ok: true; coins: number } | { ok: false; error: string };
const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');
const MISSIONS = ['lessons', 'xp', 'minutes', 'perfect'];

async function post(path: string): Promise<Result> {
  try {
    const r = await apiFetch<{ coins: number }>(path, { method: 'POST' });
    revalidatePath('/', 'layout');
    return { ok: true, coins: r.coins };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function claimMissionAction(key: string) {
  if (!MISSIONS.includes(key)) return { ok: false, error: 'mission.notFound' } satisfies Result;
  return post(`/gamification/missions/${key}/claim`);
}
export async function claimChallengeAction() {
  return post('/gamification/challenge/claim');
}
export async function buyFreezeAction() {
  return post('/gamification/shop/streak-freeze');
}
