'use client';

import { useState, useTransition } from 'react';
import { Megaphone, Send, Users } from 'lucide-react';
import { CEFR_LEVELS, type BroadcastHistoryRow, type Segment } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { tashkentDateTime } from '@/lib/format';
import { Card, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/input';
import { selectClass } from './pager';
import { broadcastAction, previewSegmentAction } from '@/app/(student)/admin/actions';

type Kind = Segment['kind'];
const PLANS = ['FREE', 'BASIC', 'PRO', 'IELTS_PRO'] as const;
const DAYS = [3, 7, 14, 30] as const;

export function Broadcaster({ history }: { history: BroadcastHistoryRow[] }) {
  const { t } = useI18n();
  const x = t.adminx.marketing;
  const plans = t.landing.pricing.plans;
  const [kind, setKind] = useState<Kind>('all');
  const [plan, setPlan] = useState<(typeof PLANS)[number]>('FREE');
  const [level, setLevel] = useState<(typeof CEFR_LEVELS)[number]>('A1');
  const [days, setDays] = useState<(typeof DAYS)[number]>(7);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, start] = useTransition();

  const segment = (): Segment =>
    kind === 'plan' ? { kind, plan } : kind === 'level' ? { kind, level } : kind === 'inactive' ? { kind, days } : { kind: 'all' };
  const reset = () => (setCount(null), setNotice(undefined));
  const errorText = error ? ((t.errors as Record<string, string>)[error] ?? t.errors.unknown) : null;

  const preview = () =>
    start(async () => {
      setError(undefined);
      const r = await previewSegmentAction(segment());
      if (!r.ok) setError(r.error);
      else setCount(r.count);
    });

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(undefined);
      setNotice(undefined);
      const p = await previewSegmentAction(segment());
      if (!p.ok) return setError(p.error);
      setCount(p.count);
      if (!window.confirm(fmt(x.confirm, { n: p.count }))) return;
      const r = await broadcastAction({ title: title.trim(), body: body.trim(), link: link.trim() || undefined, segment: segment() });
      if (!r.ok) return setError(r.error);
      setNotice(fmt(x.sent, { n: r.count }));
      setTitle('');
      setBody('');
      setLink('');
    });
  };

  return (
    <div className="mt-6 space-y-5">
      <Card>
        <form onSubmit={send} className="space-y-4" data-testid="broadcast-form">
          <fieldset>
            <legend className="text-sm font-medium">{x.audience}</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select value={kind} onChange={(e) => (setKind(e.target.value as Kind), reset())} className={selectClass} aria-label={x.audience} data-testid="segment-kind">
                {(['all', 'plan', 'level', 'inactive'] as const).map((k) => (
                  <option key={k} value={k}>
                    {x.seg[k]}
                  </option>
                ))}
              </select>
              {kind === 'plan' && (
                <select value={plan} onChange={(e) => (setPlan(e.target.value as typeof plan), reset())} className={selectClass} aria-label={x.seg.plan}>
                  {PLANS.map((p) => (
                    <option key={p} value={p}>
                      {plans[p].name}
                    </option>
                  ))}
                </select>
              )}
              {kind === 'level' && (
                <select value={level} onChange={(e) => (setLevel(e.target.value as typeof level), reset())} className={selectClass} aria-label={x.seg.level}>
                  {CEFR_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              )}
              {kind === 'inactive' && (
                <select value={days} onChange={(e) => (setDays(Number(e.target.value) as typeof days), reset())} className={selectClass} aria-label={x.seg.inactive}>
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {fmt(x.days, { n: d })}
                    </option>
                  ))}
                </select>
              )}
              <Button type="button" variant="secondary" size="sm" className="h-10" onClick={preview} disabled={pending} icon={<Users className="size-4" aria-hidden />}>
                {x.check}
              </Button>
              {count !== null && (
                <span className="text-sm font-semibold" data-testid="recipients">
                  {fmt(x.preview, { n: count })}
                </span>
              )}
            </div>
          </fieldset>
          <Field label={x.msgTitle} value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={120} />
          <label className="block space-y-1.5">
            <span className="block text-sm font-medium">{x.msgBody}</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              maxLength={1000}
              rows={4}
              className="w-full rounded-xl border border-line-strong bg-surface-solid/70 px-3.5 py-2.5 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
          <Field label={x.link} hint={x.linkHint} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/learning" maxLength={200} />
          {errorText && (
            <p role="alert" className="rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger">
              {errorText}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-xl bg-success/10 px-4 py-2.5 text-sm font-medium text-success">
              {notice}
            </p>
          )}
          <Button type="submit" loading={pending} icon={<Send className="size-4" aria-hidden />}>
            {x.send}
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader title={x.history} icon={<Megaphone className="size-5" aria-hidden />} />
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-ink-faint">{x.noHistory}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm" data-testid="broadcast-history">
            {history.map((h) => (
              <li key={h.id} className="py-2.5">
                <p className="font-medium">{h.title}</p>
                <p className="text-xs text-ink-soft">
                  {tashkentDateTime(h.createdAt)} · {x.seg[h.segment.kind]}
                  {h.segment.kind === 'plan' ? `: ${plans[h.segment.plan].name}` : h.segment.kind === 'level' ? `: ${h.segment.level}` : h.segment.kind === 'inactive' ? `: ${fmt(x.days, { n: h.segment.days })}` : ''}
                  {' · '}
                  {fmt(x.to, { n: h.count })}
                  {h.actor ? ` · ${h.actor}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
