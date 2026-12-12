import type { Metadata } from 'next';
import { CheckCircle2, CircleDashed, Database, Plug, Server } from 'lucide-react';
import { PERMISSIONS, type SystemStatus, type TelegramAdminStatus } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { sum, tashkentDateTime } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { Card, CardHeader } from '@/components/ui/card';
import { PageTitle } from '@/components/admin/bars';
import { TelegramAdmin } from '@/components/telegram/telegram-admin';

export const metadata: Metadata = { title: 'System status' };
export const dynamic = 'force-dynamic';

function uptime(sec: number) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${d ? `${d}d ` : ''}${h}h ${m}m`;
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <dt className="text-ink-soft">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

export default async function SystemPage() {
  await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const [{ t }, s, tg] = await Promise.all([getDictionary(), apiFetch<SystemStatus>('/admin/system'), apiFetch<TelegramAdminStatus>('/admin/telegram')]);
  const x = t.adminx.system;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader title={x.api} icon={<Server className="size-5" aria-hidden />} />
          <dl className="mt-2 divide-y divide-line">
            <Row k={x.version} v={<span className="font-mono">{s.api.version}</span>} />
            <Row k={x.env} v={s.api.env} />
            <Row k={x.node} v={s.api.node} />
            <Row k={x.uptime} v={`${uptime(s.api.uptimeSec)} (${tashkentDateTime(s.api.startedAt)})`} />
          </dl>
        </Card>
        <Card data-testid="db-card">
          <CardHeader title={x.db} icon={<Database className="size-5" aria-hidden />} />
          <dl className="mt-2 divide-y divide-line">
            <Row k={x.db} v={<span className={s.db.ok ? 'text-success' : 'text-danger'}>{s.db.ok ? x.ok : x.down}</span>} />
            <Row k={x.latency} v={`${s.db.latencyMs} ms`} />
            <Row k={x.migration} v={<span className="font-mono text-xs">{s.db.lastMigration ?? '—'}</span>} />
          </dl>
        </Card>
        <Card>
          <CardHeader title={x.integrations} icon={<Plug className="size-5" aria-hidden />} />
          <ul className="mt-2 space-y-2 text-sm" data-testid="integrations">
            {(Object.keys(s.integrations) as (keyof SystemStatus['integrations'])[]).map((k) => (
              <li key={k} className="flex items-center justify-between">
                <span>{x.int[k]}</span>
                {s.integrations[k] ? (
                  <span className="flex items-center gap-1.5 text-success">
                    <CheckCircle2 className="size-4" aria-hidden /> {x.connected}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-ink-faint">
                    <CircleDashed className="size-4" aria-hidden /> {x.notConnected}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title={x.records} />
          <dl className="mt-2 grid grid-cols-2 gap-x-6">
            {(Object.keys(s.counts) as (keyof SystemStatus['counts'])[]).map((k) => (
              <Row key={k} k={x.counts[k]} v={<span className="tabular-nums">{sum(s.counts[k])}</span>} />
            ))}
          </dl>
        </Card>
        <TelegramAdmin initial={tg} />
      </div>
    </div>
  );
}
