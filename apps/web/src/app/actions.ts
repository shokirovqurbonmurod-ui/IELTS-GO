'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { updatePreferencesSchema, type NavBadges, type NotificationsResponse, type UpdatePreferencesDto } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { clearAuthCookies } from '@/lib/session';
import { config } from '@/lib/config';
import { REFRESH_COOKIE, THEME_COOKIE, cookieBase } from '@/lib/cookies';
import { LOCALE_COOKIE } from '@/i18n';

const YEAR = 60 * 60 * 24 * 365;

export async function logoutAction() {
  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;
  await apiFetch('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => undefined);
  await clearAuthCookies();
  redirect('/login');
}

/**
 * Persist preferences to the profile (so web + mobile stay in sync)
 * and mirror locale/theme into cookies for instant, flash-free rendering.
 */
export async function updatePreferencesAction(input: UpdatePreferencesDto): Promise<{ ok: boolean; error?: string }> {
  const parsed = updatePreferencesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };

  const jar = await cookies();
  const base = { ...cookieBase(config.cookieSecure), httpOnly: false, maxAge: YEAR };
  if (parsed.data.locale) jar.set(LOCALE_COOKIE, parsed.data.locale, base);
  if (parsed.data.theme) jar.set(THEME_COOKIE, parsed.data.theme, base);

  try {
    await apiFetch('/users/me/preferences', { method: 'PATCH', body: parsed.data });
  } catch {
    return { ok: false, error: 'unknown' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

/** Locale switch for logged-out pages (no profile to update). */
export async function setLocaleCookieAction(locale: string) {
  const parsed = updatePreferencesSchema.safeParse({ locale });
  if (!parsed.success) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { ...cookieBase(config.cookieSecure), httpOnly: false, maxAge: YEAR });
  revalidatePath('/', 'layout');
}

export async function navBadgesAction(): Promise<NavBadges | null> {
  try {
    return await apiFetch<NavBadges>('/notifications/badges');
  } catch {
    return null;
  }
}

export async function notificationsAction(): Promise<NotificationsResponse | null> {
  try {
    return await apiFetch<NotificationsResponse>('/notifications');
  } catch {
    return null;
  }
}

export async function readNotificationsAction(): Promise<void> {
  await apiFetch('/notifications/read', { method: 'POST' }).catch(() => undefined);
}
