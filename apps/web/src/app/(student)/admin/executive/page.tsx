import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ChevronRight, Minus, OctagonAlert } from 'lucide-react';
import { PERMISSIONS, type ExecutiveKpis, type KpiTile } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { sum } from '@/lib/format';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Executive dashboard' };
export const dynamic = 'force-dynamic';

type Dict = Awaited<ReturnType<typeof getDictionary>>['t'];

function formatValue(v: number | null, unit: KpiTile['unit'], cur: string): string {
  if (v === null) return '—';
  switch (unit) {
    case 'pct':
      return `${v.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
    case 'uzs':
      return `${sum(v)} ${cur}`;
    case 'usd':
      return `$${v.toFixed(2)}`;
    case 'band':
      return v.toFixed(1);
    case 'min':
      return `${sum(v)} min`;
    case 'hours':
      return `${sum(v)} h`;
    default:
      return sum(v);
  }
}

/** Change against the previous period. Rates and bands move in points; everything else in percent. */
function Delta({ tile, x }: { tile: KpiTile; x: Dict['exec'] }) {
  const { value, prev, unit, inverse } = tile;
  if (value === null || prev === null) return null;
  const absolute = unit === 'pct' || unit === 'band';
  if (!absolute && prev === 0) {
    if (value === 0) return <span className="text-xs text-ink-faint">{x.flat}</span>;
    return <span className="text-xs font-semibold text-ink-soft">{x.isNew}</span>;
  }
  const diff = absolute ? value - prev : ((value - prev) / prev) * 100;
  const rounded = Math.round(diff * 10) / 10;
  if (rounded === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-ink-faint">
        <Minus className="size-3" aria-hidden /> {x.flat}
      </span>
    );
  }
  const up = rounded > 0;
  const good = inverse ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const label = `${up ? '+' : '−'}${Math.abs(rounded).toLocaleString('en-US', { maximumFractionDigits: 1 })}${unit === 'pct' ? ' pp' : unit === 'band' ? '' : '%'}`;
  return (
    <span
      data-testid="delta"
      className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${good ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}
      title={x.vsPrev}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

function Tile({ tile, x, cur }: { tile: KpiTile; x: Dict['exec']; cur: string }) {
  const name = x.tiles[tile.key as keyof typeof x.tiles] ?? tile.key;
  const body = (
    <>
      <p className="text-xs font-medium leading-snug text-ink-soft">{name}</p>
      <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums tracking-tight">{formatValue(tile.value, tile.unit, cur)}</p>
      <div className="mt-1 flex min-h-4 items-center justify-between gap-2">
        <Delta tile={tile} x={x} />
        {tile.href && <ChevronRight className="size-3.5 text-ink-faint" aria-hidden />}
      </div>
    </>
  );
  const cls = 'block rounded-2xl border border-line bg-surface/60 p-3.5 transition';
  return tile.href ? (
    <Link href={tile.href} data-testid={`kpi-${tile.key}`} className={`${cls} hover:border-brand/50 hover:bg-surface`} aria-label={`${name}: ${x.details}`}>
      {body}
    </Link>
  ) : (
    <div data-testid={`kpi-${tile.key}`} className={cls}>
      {body}
    </div>
  );
}

/** One measure per chart, same hue everywhere; the hover title carries the exact value. */
function MiniChart({ title, points, cur }: { title: string; points: { date: string; v: number }[]; cur?: string }) {
  const max = Math.max(1, ...points.map((p) => p.v));
  const total = points.reduce((a, p) => a + p.v, 0);
  const last = points[points.length - 1];
  return (
    <Card data-testid="exec-chart">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs tabular-nums text-ink-soft">
          Σ {sum(total)}
          {cur ? ` ${cur}` : ''}
        </span>
      </div>
      <div className="mt-3 flex h-24 items-end gap-[2px]" role="img" aria-label={`${title}: ${points.map((p) => `${p.date} ${p.v}`).join(', ')}`}>
        {points.map((p) => (
          <div key={p.date} className="group relative flex h-full flex-1 items-end" title={`${p.date}: ${sum(p.v)}${cur ? ` ${cur}` : ''}`}>
            <div
              className="w-full rounded-t-[3px] bg-brand transition group-hover:opacity-80"
              style={{ height: p.v ? `${Math.max(4, (p.v / max) * 100)}%` : '2px', opacity: p.v ? 1 : 0.2 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] tabular-nums text-ink-faint">
        <span>{points[0]?.date.slice(5)}</span>
        <span>{last?.date.slice(5)}</span>
      </div>
    </Card>
  );
}

export default async function ExecutivePage() {
  await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  const [{ t }, k] = await Promise.all([getDictionary(), apiFetch<ExecutiveKpis>('/admin/executive')]);
  const x = t.exec;
  const cur = t.landing.pricing.currency;
  const time = new Date(k.generatedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' });
  const charts = [
    { key: 'signups', pts: k.daily.map((d) => ({ date: d.date, v: d.signups })) },
    { key: 'active', pts: k.daily.map((d) => ({ date: d.date, v: d.active })) },
    { key: 'lessons', pts: k.daily.map((d) => ({ date: d.date, v: d.lessons })) },
    { key: 'revenueUzs', pts: k.daily.map((d) => ({ date: d.date, v: d.revenueUzs })), cur },
  ] as const;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{x.title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-ink-soft">{x.subtitle}</p>
        </div>
        <span className="text-xs text-ink-faint" data-testid="exec-updated">
          {fmt(x.updated, { time })}
        </span>
      </div>

      <section className="mt-6" aria-labelledby="exec-alerts">
        <h2 id="exec-alerts" className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">
          {x.alertsTitle}
        </h2>
        {k.alerts.length === 0 ? (
          <p className="mt-2 rounded-2xl border border-line bg-surface/60 px-4 py-3 text-sm text-ink-soft" data-testid="exec-no-alerts">
            {x.noAlerts}
          </p>
        ) : (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {k.alerts.map((a) => {
              const Icon = a.level === 'critical' ? OctagonAlert : AlertTriangle;
              return (
                <li key={a.key}>
                  <Link
                    href={a.href}
                    data-testid={`alert-${a.key}`}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition hover:bg-surface ${
                      a.level === 'critical' ? 'border-rose-500/40 bg-rose-500/5' : 'border-amber-500/40 bg-amber-500/5'
                    }`}
                  >
                    <Icon className={`size-4 shrink-0 ${a.level === 'critical' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`} aria-hidden />
                    <span className="flex-1 text-ink">{fmt(x.alerts[a.key], { n: a.n })}</span>
                    <ChevronRight className="size-4 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {k.sections.map((s) => (
        <section key={s.key} className="mt-7" aria-labelledby={`sec-${s.key}`} data-testid={`section-${s.key}`}>
          <h2 id={`sec-${s.key}`} className="font-display text-lg font-bold tracking-tight">
            {x.sections[s.key]}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {s.tiles.map((tile) => (
              <Tile key={tile.key} tile={tile} x={x} cur={cur} />
            ))}
          </div>
        </section>
      ))}

      <section className="mt-8" aria-labelledby="exec-charts">
        <h2 id="exec-charts" className="font-display text-lg font-bold tracking-tight">
          {x.charts.title}
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {charts.map((c) => (
            <MiniChart key={c.key} title={x.charts[c.key]} points={[...c.pts]} cur={'cur' in c ? c.cur : undefined} />
          ))}
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-ink-soft">{x.charts.title} · table</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs tabular-nums" data-testid="exec-table">
              <thead className="text-ink-faint">
                <tr>
                  <th className="py-1 text-left font-medium">date</th>
                  {charts.map((c) => (
                    <th key={c.key} className="py-1 text-right font-medium">
                      {x.charts[c.key]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {k.daily.map((d) => (
                  <tr key={d.date} className="border-t border-line">
                    <td className="py-1">{d.date}</td>
                    <td className="py-1 text-right">{sum(d.signups)}</td>
                    <td className="py-1 text-right">{sum(d.active)}</td>
                    <td className="py-1 text-right">{sum(d.lessons)}</td>
                    <td className="py-1 text-right">{sum(d.revenueUzs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <p className="mt-6 text-xs text-ink-faint">{x.estimate}</p>
    </div>
  );
}
