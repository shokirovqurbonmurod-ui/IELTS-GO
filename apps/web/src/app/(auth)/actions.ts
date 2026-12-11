'use server';

import { redirect } from 'next/navigation';
import { loginSchema, registerSchema, type AuthResponse } from '@ea/shared';
import { apiFetch, ApiError } from '@/lib/api';
import { setAuthCookies } from '@/lib/session';
import { getLocale } from '@/i18n';

export interface AuthFormState {
  /** i18n error keys per field, plus `form` for non-field errors */
  errors?: Partial<Record<'fullName' | 'email' | 'password' | 'form', string>>;
  values?: { fullName?: string; email?: string };
}

/** Only allow same-site relative redirects (prevents open-redirect attacks). */
function safeNext(next: FormDataEntryValue | null) {
  const v = typeof next === 'string' ? next : '';
  return v.startsWith('/') && !v.startsWith('//') ? v : '/dashboard';
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: AuthFormState['errors'] = {};
  for (const i of issues) {
    const key = String(i.path[0]) as keyof NonNullable<AuthFormState['errors']>;
    errors[key] ??= i.message;
  }
  return errors;
}

function apiErrorKey(e: unknown) {
  if (e instanceof ApiError) return e.status === 0 ? 'network' : e.code;
  return 'unknown';
}

export async function loginAction(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = { email: form.get('email'), password: form.get('password') };
  const values = { email: String(input.email ?? '') };
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error.issues), values };

  let res: AuthResponse;
  try {
    res = await apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: parsed.data, auth: false });
  } catch (e) {
    return { errors: { form: apiErrorKey(e) }, values };
  }
  await setAuthCookies(res.tokens, res.user.locale);
  redirect(safeNext(form.get('next')));
}

export async function registerAction(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const input = {
    fullName: form.get('fullName'),
    email: form.get('email'),
    password: form.get('password'),
    locale: await getLocale(),
  };
  const values = { fullName: String(input.fullName ?? ''), email: String(input.email ?? '') };
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { errors: fieldErrors(parsed.error.issues), values };

  let res: AuthResponse;
  try {
    res = await apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: parsed.data, auth: false });
  } catch (e) {
    const key = apiErrorKey(e);
    return { errors: key === 'email.taken' ? { email: key } : { form: key }, values };
  }
  await setAuthCookies(res.tokens, res.user.locale);
  // New learners answer 3 onboarding questions, then take the placement test.
  redirect('/onboarding');
}
