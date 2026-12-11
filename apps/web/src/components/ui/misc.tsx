import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'success' | 'warning'; className?: string }) {
  const tones = {
    neutral: 'bg-surface-muted text-ink-soft',
    brand: 'bg-brand/12 text-brand-ink',
    success: 'bg-success/12 text-success',
    warning: 'bg-warning/15 text-warning',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-8 text-center">
      {icon && <div className="text-ink-faint">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {text && <p className="max-w-xs text-xs text-ink-faint">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-surface-muted', className)} aria-hidden />;
}

export function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand-gradient text-white shadow-[0_6px_16px_-6px_var(--brand)]">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 19V7l8-4 8 4v12" />
          <path d="M9 19v-6h6v6" />
        </svg>
      </span>
      {withText && (
        <span className="font-display text-[17px] font-bold tracking-tight text-ink">
          English<span className="text-gradient">Academy</span>
        </span>
      )}
    </span>
  );
}
