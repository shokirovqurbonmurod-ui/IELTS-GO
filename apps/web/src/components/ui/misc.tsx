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

export function Logo({ className, withText = true, onDark = false }: { className?: string; withText?: boolean; onDark?: boolean }) {
  if (!withText) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/icon.png" alt="IELTS GO" width={36} height={36} className={cn('size-9', className)} />;
  }
  if (onDark) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/logo-dark.png" alt="IELTS GO — Learn • Practice • Achieve" width={1540} height={368} className={cn('h-12 w-auto', className)} />;
  }
  return (
    <span className={cn('inline-flex items-center', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="IELTS GO — Learn • Practice • Achieve" width={1540} height={368} className="h-10 w-auto dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-dark.png" alt="" aria-hidden width={1540} height={368} className="hidden h-10 w-auto dark:block" />
    </span>
  );
}
