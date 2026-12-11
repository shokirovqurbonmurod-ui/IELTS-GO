import { Construction } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from './card';
import { Badge } from './misc';
import { LinkButton } from './button';

/** Honest placeholder for roadmap sections: no fake UI, clearly labelled with its phase. */
export function ComingSoon({ title, phase, t }: { title: string; phase: number; t: Dictionary }) {
  return (
    <Card className="mx-auto mt-6 max-w-xl text-center">
      <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-surface-muted text-brand">
        <Construction className="size-7" />
      </span>
      <Badge tone="brand">{fmt(t.common.comingIn, { phase })}</Badge>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{t.comingSoon.text}</p>
      <LinkButton href="/dashboard" variant="secondary" className="mt-6">
        {t.comingSoon.back}
      </LinkButton>
    </Card>
  );
}
