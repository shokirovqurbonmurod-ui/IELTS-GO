import type { Metadata } from 'next';
import { apiFetch } from '@/lib/api';
import { getDictionary } from '@/i18n';
import { SettingsForm, type ProfilePrefs } from './settings-form';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const [{ t }, profile] = await Promise.all([getDictionary(), apiFetch<ProfilePrefs>('/users/me/profile')]);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">{t.settings.title}</h1>
      <p className="mt-1 text-sm text-ink-soft">{t.settings.subtitle}</p>
      <SettingsForm profile={profile} />
    </div>
  );
}
