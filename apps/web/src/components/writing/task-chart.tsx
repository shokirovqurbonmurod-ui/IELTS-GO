'use client';

import { useState } from 'react';
import type { WritingChart } from '@ea/shared';
import { useI18n } from '@/i18n/client';

const COLOR = (i: number) => `var(--series-${(i % 5) + 1})`;
const W = 640;
const H = 300;
const PAD = { l: 44, r: 96, t: 16, b: 32 };

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  const n = Math.ceil(v / p);
  return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

type Tip = { x: number; y: number; text: string } | null;

function Legend({ c }: { c: WritingChart }) {
  const names = c.type === 'pie' ? c.labels : c.series.map((s) => s.name);
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
      {names.map((n, i) => (
        <li key={n} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: COLOR(i) }} aria-hidden /> {n}
        </li>
      ))}
    </ul>
  );
}

function Axes({ max, unit }: { max: number; unit: string }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max);
  return (
    <g>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--viz-grid)" />
          <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" className="fill-ink-faint text-[11px]">
            {Math.round(v * 10) / 10}
          </text>
        </g>
      ))}
      <text x={PAD.l} y={10} className="fill-ink-faint text-[10px]">{unit}</text>
    </g>
  );
}

function Bars({ c, setTip }: { c: WritingChart; setTip: (t: Tip) => void }) {
  const max = niceMax(Math.max(...c.series.flatMap((s) => s.values)));
  const plotW = W - PAD.l - PAD.r;
  const groupW = plotW / c.labels.length;
  const barW = Math.min(28, (groupW * 0.7) / c.series.length - 2);
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max);
  return (
    <>
      <Axes max={max} unit={c.unit} />
      {c.labels.map((l, li) => {
        const gx = PAD.l + groupW * li + (groupW - (barW + 2) * c.series.length) / 2;
        return (
          <g key={l}>
            {c.series.map((s, si) => {
              const v = s.values[li] ?? 0;
              const x = gx + si * (barW + 2);
              const top = y(v);
              const h = H - PAD.b - top;
              const r = Math.min(4, h / 2, barW / 2);
              return (
                <path
                  key={s.name}
                  d={`M${x},${H - PAD.b} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${H - PAD.b} Z`}
                  fill={COLOR(si)}
                  onMouseEnter={() => setTip({ x: x + barW / 2, y: top, text: `${s.name} · ${l}: ${v}` })}
                  onMouseLeave={() => setTip(null)}
                />
              );
            })}
            <text x={PAD.l + groupW * li + groupW / 2} y={H - 10} textAnchor="middle" className="fill-ink-soft text-[11px]">
              {l}
            </text>
          </g>
        );
      })}
    </>
  );
}

function Lines({ c, setTip }: { c: WritingChart; setTip: (t: Tip) => void }) {
  const max = niceMax(Math.max(...c.series.flatMap((s) => s.values)));
  const plotW = W - PAD.l - PAD.r;
  const x = (i: number) => PAD.l + (c.labels.length === 1 ? plotW / 2 : (plotW * i) / (c.labels.length - 1));
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max);
  // End labels, nudged apart so they never overlap.
  const ends = c.series.map((s, i) => ({ i, y: y(s.values.at(-1) ?? 0) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k]!.y - ends[k - 1]!.y < 13) ends[k]!.y = ends[k - 1]!.y + 13;
  return (
    <>
      <Axes max={max} unit={c.unit} />
      {c.labels.map((l, i) => (
        <text key={l} x={x(i)} y={H - 10} textAnchor="middle" className="fill-ink-soft text-[11px]">
          {l}
        </text>
      ))}
      {c.series.map((s, si) => (
        <g key={s.name}>
          <polyline points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={COLOR(si)} strokeWidth={2} strokeLinejoin="round" />
          {s.values.map((v, i) => (
            <g key={i} onMouseEnter={() => setTip({ x: x(i), y: y(v), text: `${s.name} · ${c.labels[i]}: ${v}` })} onMouseLeave={() => setTip(null)}>
              <circle cx={x(i)} cy={y(v)} r={12} fill="transparent" />
              <circle cx={x(i)} cy={y(v)} r={4} fill={COLOR(si)} stroke="var(--color-surface-solid, #fff)" strokeWidth={2} />
            </g>
          ))}
          <text x={W - PAD.r + 8} y={(ends.find((e) => e.i === si)?.y ?? 0) + 4} className="fill-ink-soft text-[11px]">
            {s.name}
          </text>
        </g>
      ))}
    </>
  );
}

function Pies({ c, setTip }: { c: WritingChart; setTip: (t: Tip) => void }) {
  const R = 100;
  return (
    <>
      {c.series.map((s, si) => {
        const cx = W / 2 + (si - (c.series.length - 1) / 2) * 260;
        const cy = H / 2 - 6;
        const total = s.values.reduce((a, b) => a + b, 0) || 1;
        let a0 = -Math.PI / 2;
        return (
          <g key={s.name}>
            {s.values.map((v, i) => {
              const a1 = a0 + (v / total) * Math.PI * 2;
              const large = a1 - a0 > Math.PI ? 1 : 0;
              const p = (a: number) => `${cx + R * Math.cos(a)},${cy + R * Math.sin(a)}`;
              const mid = (a0 + a1) / 2;
              const d = `M${cx},${cy} L${p(a0)} A${R},${R} 0 ${large} 1 ${p(a1)} Z`;
              const label = { x: cx + R * 0.65 * Math.cos(mid), y: cy + R * 0.65 * Math.sin(mid) };
              a0 = a1;
              return (
                <g key={i} onMouseEnter={() => setTip({ x: label.x, y: label.y - 8, text: `${s.name} · ${c.labels[i]}: ${v}${c.unit}` })} onMouseLeave={() => setTip(null)}>
                  <path d={d} fill={COLOR(i)} stroke="var(--color-surface-solid, #fff)" strokeWidth={2} />
                  {v >= 8 && (
                    <text x={label.x} y={label.y + 4} textAnchor="middle" className="pointer-events-none fill-ink text-[11px] font-semibold" stroke="var(--color-surface-solid, #fff)" strokeWidth={3} paintOrder="stroke">
                      {v}
                      {c.unit}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={cx} y={H - 6} textAnchor="middle" className="fill-ink text-[12px] font-semibold">
              {s.name}
            </text>
          </g>
        );
      })}
    </>
  );
}

function Table({ c }: { c: WritingChart }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-ink-soft">
            <th className="py-2 pr-3 font-medium">{c.unit}</th>
            {c.series.map((s) => (
              <th key={s.name} className="py-2 pr-3 text-right font-semibold text-ink">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {c.labels.map((l, i) => (
            <tr key={l} className="border-b border-line/60">
              <th className="py-1.5 pr-3 text-left font-medium">{l}</th>
              {c.series.map((s) => (
                <td key={s.name} className="py-1.5 pr-3 text-right tabular-nums">
                  {s.values[i]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Draws the invented data of an IELTS Task 1 prompt, with a data table for screen readers. */
export function TaskChart({ chart }: { chart: WritingChart }) {
  const { t } = useI18n();
  const [tip, setTip] = useState<Tip>(null);
  return (
    <figure className="viz rounded-2xl border border-line bg-surface/70 p-4" data-testid="task-chart" data-type={chart.type}>
      <figcaption className="mb-2 font-semibold">{chart.title}</figcaption>
      {chart.type === 'table' ? (
        <Table c={chart} />
      ) : (
        <>
          {chart.type !== 'line' || chart.series.length > 1 ? <Legend c={chart} /> : null}
          <div className="relative mt-2">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={chart.title}>
              {chart.type === 'bar' && <Bars c={chart} setTip={setTip} />}
              {chart.type === 'line' && <Lines c={chart} setTip={setTip} />}
              {chart.type === 'pie' && <Pies c={chart} setTip={setTip} />}
            </svg>
            {tip && (
              <span
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2 py-1 text-xs whitespace-nowrap text-surface shadow"
                style={{ left: `${(tip.x / W) * 100}%`, top: `calc(${(tip.y / H) * 100}% - 6px)` }}
              >
                {tip.text}
              </span>
            )}
          </div>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-xs font-medium text-brand">{t.writing.showData}</summary>
            <div className="mt-2">
              <Table c={chart} />
            </div>
          </details>
        </>
      )}
      <p className="mt-2 text-[11px] text-ink-faint">{t.writing.invented}</p>
    </figure>
  );
}
