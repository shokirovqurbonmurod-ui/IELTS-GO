import 'server-only';
import { cookies, headers } from 'next/headers';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@ea/shared';
import en, { type Dictionary } from './dictionaries/en';
import uz from './dictionaries/uz';
import ru from './dictionaries/ru';

export type { Dictionary };
export const LOCALE_COOKIE = 'ea_locale';

const dictionaries: Record<Locale, Dictionary> = { en, uz, ru };

export const isLocale = (v: unknown): v is Locale => typeof v === 'string' && (LOCALES as readonly string[]).includes(v);

/**
 * Interface locale resolution: cookie (user choice, synced from profile) →
 * Accept-Language → default (uz). Independent of the studied language (English).
 */
export async function getLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const accept = (await headers()).get('accept-language') ?? '';
  for (const part of accept.split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return DEFAULT_LOCALE;
}

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
