import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { buttonClasses } from '@/components/ui/button';

/** Server-side pagination with plain links (keeps the other query params). */
export function Pager({ t, base, params, page, pageSize, total }: { t: Dictionary; base: string; params: Record<string, string | undefined>; page: number; pageSize: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter((e): e is [string, string] => !!e[1]));
    return `${base}?${q.toString()}`;
  };
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft">
      <span>{fmt(t.admin.total, { n: total })}</span>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 && (
            <Link href={href(page - 1)} className={buttonClasses('secondary', 'sm')}>
              <ChevronLeft className="size-4" aria-hidden /> {t.admin.prev}
            </Link>
          )}
          <span>{fmt(t.admin.page, { n: page, total: pages })}</span>
          {page < pages && (
            <Link href={href(page + 1)} className={buttonClasses('secondary', 'sm')}>
              {t.admin.next} <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export const selectClass =
  'h-10 rounded-xl border border-line-strong bg-surface-solid/70 px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring';
