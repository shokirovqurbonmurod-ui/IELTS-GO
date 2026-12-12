import type { NotebookItem } from '@ea/shared';
import { apiRaw } from '@/lib/api';

const cell = (v: string | null | undefined) => {
  const s = (v ?? '').replace(/\r?\n/g, ' ');
  // Quote every cell; neutralise spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** The signed-in learner's notebook as a CSV file (UTF-8 with BOM so Excel shows Uzbek and Russian letters). */
export async function GET() {
  const res = await apiRaw('/notebook/export');
  if (!res.ok) return new Response(null, { status: res.status === 401 ? 401 : 502 });
  const items = (await res.json()) as NotebookItem[];
  const rows = [
    ['term', 'meaning', 'example', 'note', 'tags', 'status', 'next_review'].map(cell).join(','),
    ...items.map((i) => [i.term, i.meaning, i.example, i.note, i.tags.join(' '), i.status, i.nextReviewAt?.slice(0, 10) ?? ''].map(cell).join(',')),
  ];
  return new Response(`﻿${rows.join('\r\n')}\r\n`, {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="ielts-go-notebook.csv"', 'cache-control': 'no-store' },
  });
}
