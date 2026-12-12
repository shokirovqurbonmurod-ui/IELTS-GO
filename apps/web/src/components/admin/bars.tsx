/** Minimal accessible column chart (server-rendered, no JS). */
export function Bars({ data, color = 'bg-brand', height = 120, testId }: { data: { label: string; value: number; title?: string }[]; color?: string; height?: number; testId?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="mt-4 flex items-end gap-1" style={{ height: height + 34 }} role="img" aria-label={data.map((d) => `${d.title ?? d.label}: ${d.value}`).join(', ')} data-testid={testId}>
      {data.map((d, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${d.title ?? d.label}: ${d.value}`}>
          <span className="text-[9px] font-semibold tabular-nums text-ink-soft">{d.value || ''}</span>
          <div className={`w-full rounded-t ${color}`} style={{ height: `${Math.max(2, (d.value / max) * height)}px`, opacity: d.value ? 1 : 0.2 }} />
          <span className="truncate text-[9px] tabular-nums text-ink-faint">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <>
      <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
    </>
  );
}
