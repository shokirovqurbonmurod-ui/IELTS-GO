import { AlertTriangle, Zap } from 'lucide-react';
import type { AiStatus } from '@ea/shared';
import type { Dictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';

export function AiStatusBar({ status, t }: { status: AiStatus; t: Dictionary }) {
  if (!status.available)
    return (
      <p className="flex items-start gap-2 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm" data-testid="ai-unavailable">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {t.ai.unavailable}
      </p>
    );
  const left = Math.max(0, status.limit - status.used);
  return (
    <p className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', left ? 'bg-brand/10 text-brand' : 'bg-warning/15 text-warning')} data-testid="ai-quota">
      <Zap className="size-3.5" aria-hidden /> {fmt(t.ai.quota, { left, limit: status.limit })}
    </p>
  );
}
