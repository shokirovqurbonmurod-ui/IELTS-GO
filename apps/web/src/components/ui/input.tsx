'use client';

import { useId, useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/cn';

type Props = ComponentProps<'input'> & {
  label: string;
  error?: string;
  hint?: string;
  showLabel?: string;
  hideLabel?: string;
};

/** Accessible text field: label, hint and error are wired with aria attributes. */
export function Field({ label, error, hint, type = 'text', className, showLabel = 'Show', hideLabel = 'Hide', ...rest }: Props) {
  const id = useId();
  const [reveal, setReveal] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && reveal ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'h-11 w-full rounded-xl border bg-surface-solid/70 px-3.5 text-[15px] text-ink placeholder:text-ink-faint',
            'transition-colors focus:outline-none focus:ring-2 focus:ring-ring',
            error ? 'border-danger' : 'border-line-strong focus:border-brand',
            isPassword && 'pr-11',
            className,
          )}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-faint hover:text-ink"
            aria-label={reveal ? hideLabel : showLabel}
          >
            {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-ink-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
