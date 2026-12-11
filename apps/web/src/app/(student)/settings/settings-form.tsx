'use client';

import { useState, useTransition } from 'react';
import { Check } from 'lucide-react';
import {
  CEFR_LEVELS, DAILY_GOAL_OPTIONS, LOCALES, LOCALE_LABELS,
  type CefrLevel, type Locale, type ThemePreference,
} from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { updatePreferencesAction } from '@/app/actions';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export interface ProfilePrefs {
  locale: Locale;
  theme: ThemePreference;
  dailyGoalMinutes: number;
  dailyWordGoal: number;
  targetLevel: CefrLevel | null;
}

function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-xl border px-3.5 py-2 text-sm font-medium transition-all',
            value === o.value ? 'border-brand bg-brand/10 text-brand-ink' : 'border-line-strong text-ink-soft hover:border-brand/40 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsForm({ profile }: { profile: ProfilePrefs }) {
  const { t } = useI18n();
  const [state, setState] = useState(profile);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle');

  const save = () =>
    start(async () => {
      const res = await updatePreferencesAction({
        locale: state.locale,
        theme: state.theme,
        dailyGoalMinutes: state.dailyGoalMinutes,
        dailyWordGoal: state.dailyWordGoal,
        ...(state.targetLevel ? { targetLevel: state.targetLevel } : {}),
      });
      setStatus(res.ok ? 'saved' : 'error');
      if (res.ok) {
        document.documentElement.classList.remove('light', 'dark', 'system');
        document.documentElement.classList.add(state.theme);
      }
    });

  return (
    <Card className="mt-6 space-y-7">
      <CardHeader title={t.settings.preferences} />
      <div className="space-y-2">
        <p className="text-sm font-semibold">{t.common.language}</p>
        <p className="text-xs text-ink-faint">{t.settings.languageHint}</p>
        <Segmented label={t.common.language} value={state.locale} onChange={(locale) => setState({ ...state, locale })} options={LOCALES.map((l) => ({ value: l, label: LOCALE_LABELS[l] }))} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold">{t.common.theme}</p>
        <Segmented
          label={t.common.theme}
          value={state.theme}
          onChange={(theme) => setState({ ...state, theme })}
          options={[
            { value: 'light', label: t.common.light },
            { value: 'dark', label: t.common.dark },
            { value: 'system', label: t.common.system },
          ]}
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold">{t.settings.dailyGoal}</p>
        <Segmented
          label={t.settings.dailyGoal}
          value={state.dailyGoalMinutes}
          onChange={(dailyGoalMinutes) => setState({ ...state, dailyGoalMinutes })}
          options={DAILY_GOAL_OPTIONS.map((m) => ({ value: m, label: `${m} ${t.common.minutes}` }))}
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="daily-words" className="flex items-baseline justify-between text-sm font-semibold">
          {t.onboarding.wordsLabel}
          <span className="font-display text-xl font-bold tabular-nums text-brand">{state.dailyWordGoal}</span>
        </label>
        <input
          id="daily-words"
          type="range"
          min={10}
          max={100}
          step={5}
          value={state.dailyWordGoal}
          onChange={(e) => setState({ ...state, dailyWordGoal: Number(e.target.value) })}
          className="w-full accent-[var(--brand)]"
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold">{t.settings.targetLevel}</p>
        <Segmented
          label={t.settings.targetLevel}
          value={state.targetLevel ?? ('' as CefrLevel)}
          onChange={(targetLevel) => setState({ ...state, targetLevel })}
          options={CEFR_LEVELS.map((l) => ({ value: l, label: `${l} · ${t.onboarding.cefr[l]}` }))}
        />
      </div>
      <div className="flex items-center gap-3 border-t border-line pt-5">
        <Button onClick={save} loading={pending}>
          {t.common.save}
        </Button>
        {status === 'saved' && !pending && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-success" role="status">
            <Check className="size-4" /> {t.common.saved}
          </span>
        )}
        {status === 'error' && !pending && (
          <span className="text-sm font-medium text-danger" role="alert">
            {t.errors.unknown}
          </span>
        )}
      </div>
    </Card>
  );
}
