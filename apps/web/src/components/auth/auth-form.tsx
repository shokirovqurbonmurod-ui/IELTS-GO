'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useI18n } from '@/i18n/client';
import { Field } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { loginAction, registerAction, type AuthFormState } from '@/app/(auth)/actions';

type ErrorKey = keyof ReturnType<typeof useI18n>['t']['errors'];

/** Login and register share one accessible form; validation runs again on the server. */
export function AuthForm({ mode, next }: { mode: 'login' | 'register'; next?: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<AuthFormState, FormData>(mode === 'login' ? loginAction : registerAction, {});
  const err = (k?: string) => (k ? (t.errors[k as ErrorKey] ?? t.errors.unknown) : undefined);
  const isLogin = mode === 'login';

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight">{isLogin ? t.auth.loginTitle : t.auth.registerTitle}</h1>
      <p className="mt-2 text-ink-soft">{isLogin ? t.auth.loginSubtitle : t.auth.registerSubtitle}</p>

      <form action={action} className="mt-8 space-y-4" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        {state.errors?.form && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {err(state.errors.form)}
          </div>
        )}
        {!isLogin && (
          <Field
            label={t.auth.fullName}
            name="fullName"
            autoComplete="name"
            defaultValue={state.values?.fullName}
            error={err(state.errors?.fullName)}
            required
          />
        )}
        <Field
          label={t.auth.email}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={state.values?.email}
          error={err(state.errors?.email)}
          required
        />
        <Field
          label={t.auth.password}
          name="password"
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          hint={isLogin ? undefined : t.auth.passwordHint}
          error={err(state.errors?.password)}
          showLabel={t.auth.showPassword}
          hideLabel={t.auth.hidePassword}
          required
        />
        <Button type="submit" size="lg" className="w-full" loading={pending}>
          {isLogin ? t.auth.login : t.auth.register}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        {isLogin ? t.auth.noAccount : t.auth.haveAccount}{' '}
        <Link href={isLogin ? '/register' : '/login'} className="font-semibold text-brand hover:underline">
          {isLogin ? t.auth.signUp : t.auth.signIn}
        </Link>
      </p>
      {isLogin && process.env.NODE_ENV !== 'production' && (
        <p className="mt-6 rounded-xl bg-surface-muted px-3 py-2 text-center font-mono text-xs text-ink-faint">{t.auth.demoHint}</p>
      )}
    </div>
  );
}
