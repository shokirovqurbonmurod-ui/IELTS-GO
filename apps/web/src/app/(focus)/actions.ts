'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import {
  onboardingSchema,
  placementBlockSchema,
  type OnboardingDto,
  type PlacementBlockDto,
  type PlacementState,
} from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const errorKey = (e: unknown) => (e instanceof ApiError ? (e.status === 0 ? 'network' : e.code) : 'unknown');

export async function saveOnboardingAction(input: OnboardingDto): Promise<{ ok: false; error: string } | undefined> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'unknown' };
  try {
    await apiFetch('/users/me/onboarding', { method: 'POST', body: parsed.data });
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
  revalidatePath('/', 'layout');
  redirect('/placement');
}

export async function startPlacementAction(): Promise<Result<PlacementState>> {
  try {
    return { ok: true, data: await apiFetch<PlacementState>('/placement/start', { method: 'POST' }) };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}

export async function submitPlacementBlockAction(attemptId: string, input: PlacementBlockDto): Promise<Result<PlacementState>> {
  const parsed = placementBlockSchema.safeParse(input);
  if (!parsed.success || !/^[0-9a-f-]{36}$/i.test(attemptId)) return { ok: false, error: 'unknown' };
  try {
    const data = await apiFetch<PlacementState>(`/placement/${attemptId}/blocks`, { method: 'POST', body: parsed.data });
    if (data.status === 'done') revalidatePath('/', 'layout');
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: errorKey(e) };
  }
}
