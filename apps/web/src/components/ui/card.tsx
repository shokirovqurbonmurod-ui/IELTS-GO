import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Glass card — the main container of the design system. */
export function Card({ className, ...rest }: ComponentProps<'section'>) {
  return <section className={cn('glass rounded-[var(--radius-card)] p-5 sm:p-6', className)} {...rest} />;
}

export function CardHeader({ title, icon, action, subtitle }: { title: ReactNode; icon?: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon && <span className="grid size-8 place-items-center rounded-lg bg-surface-muted text-brand">{icon}</span>}
        <div>
          <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-ink-faint">{subtitle}</p>}
        </div>
      </div>
      {action}
    </header>
  );
}
