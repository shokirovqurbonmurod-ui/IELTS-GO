'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { EyeOff, X } from 'lucide-react';
import type { ChatReportView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { resolveChatReportAction } from '@/app/(student)/admin/actions';

export function ChatReportRow({ r }: { r: ChatReportView }) {
  const { t } = useI18n();
  const x = t.chatMod;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const act = (action: 'hide' | 'dismiss') =>
    start(async () => {
      const res = await resolveChatReportAction(r.id, action);
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  return (
    <li className="p-5" data-testid="report">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-ink-faint">
        <span>{fmt(x.from, { name: r.message.sender.name })}</span>
        <span>{r.message.chatType === 'CLASS' ? fmt(x.inChat, { chat: r.message.chatTitle }) : x.directChat}</span>
        <span>{tashkentDateTime(r.message.createdAt)}</span>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-surface-muted px-3 py-2 text-sm" data-testid="report-body">
        {r.message.body}
      </p>
      <p className="mt-2 text-sm">
        <span className="font-semibold">{fmt(x.reportedBy, { name: r.reporter.name })}</span>
        <span className="text-ink-soft"> · {x.reason}: {r.reason || x.noReason}</span>
      </p>
      {error && <p className="mt-2 text-sm text-danger">{(t.errors as Record<string, string>)[error] ?? t.errors.unknown}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {r.message.deleted ? (
          <span className="text-xs font-semibold text-ink-faint">{x.alreadyDeleted}</span>
        ) : (
          <Button size="sm" variant="danger" loading={pending} onClick={() => act('hide')} icon={<EyeOff className="size-4" aria-hidden />} data-testid="report-hide">
            {x.hide}
          </Button>
        )}
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => act('dismiss')} icon={<X className="size-4" aria-hidden />} data-testid="report-dismiss">
          {x.dismiss}
        </Button>
      </div>
    </li>
  );
}
