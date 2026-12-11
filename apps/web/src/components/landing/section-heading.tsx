import type { ReactNode } from 'react';

export function SectionHeading({ eyebrow, title, subtitle }: { eyebrow?: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand">{eyebrow}</p>}
      <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">{title}</h2>
      {subtitle && <p className="mt-4 text-base text-ink-soft sm:text-lg">{subtitle}</p>}
    </div>
  );
}
