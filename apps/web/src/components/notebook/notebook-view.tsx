'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpenCheck, Check, Download, Pencil, Plus, Search, Sparkles, Trash2, Volume2, X } from 'lucide-react';
import type { NotebookItem, NotebookList, NotebookLookup, NotebookQuery } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDate } from '@/lib/format';
import { Button, LinkButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/misc';
import { speakLines, useSpeechSupported } from '@/components/learning/speech';
import { createEntryAction, deleteEntryAction, lookupAction, updateEntryAction } from '@/app/(student)/notebook/actions';

const STATUS_TONE = { NEW: 'neutral', LEARNING: 'warning', REVIEW: 'brand', MASTERED: 'success' } as const;
const fieldBase =
  'rounded-xl border border-line bg-surface-solid px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand/60 focus:ring-2 focus:ring-brand/20';
const field = `w-full ${fieldBase}`;
const splitTags = (s: string) =>
  s
    .split(/[,;]/)
    .map((x) => x.trim())
    .filter(Boolean);

function useErr() {
  const { t } = useI18n();
  return (code: string | null) => (code ? (t.errors[code as keyof typeof t.errors] ?? t.errors.unknown) : null);
}

/* ---------------- Add / edit form ---------------- */

function EntryForm({ initial, onDone, onCancel }: { initial?: NotebookItem; onDone: () => void; onCancel?: () => void }) {
  const { t } = useI18n();
  const a = t.notebook.add;
  const errText = useErr();
  const [term, setTerm] = useState(initial?.term ?? '');
  const [meaning, setMeaning] = useState(initial?.meaning ?? '');
  const [example, setExample] = useState(initial?.example ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [tags, setTags] = useState(initial?.tags.join(', ') ?? '');
  const [hint, setHint] = useState<NotebookLookup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const termRef = useRef<HTMLInputElement>(null);

  async function lookup() {
    if (initial || !term.trim()) return setHint(null);
    setHint(await lookupAction(term));
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    start(async () => {
      const dto = { term, meaning, example: example || null, note: note || null, tags: splitTags(tags) };
      const r = initial ? await updateEntryAction(initial.id, dto) : await createEntryAction(dto);
      if (!r.ok) return setError(r.error);
      if (!initial) {
        setTerm('');
        setMeaning('');
        setExample('');
        setNote('');
        setHint(null);
        termRef.current?.focus();
      }
      onDone();
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" data-testid={initial ? 'edit-form' : 'add-form'}>
      <label className="grid gap-1 text-sm font-medium">
        {a.term}
        <input ref={termRef} className={field} value={term} onChange={(e) => setTerm(e.target.value)} onBlur={lookup} placeholder={a.termPh} maxLength={120} required data-testid="nb-term" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        {a.meaning}
        <input className={field} value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder={a.meaningPh} maxLength={500} required data-testid="nb-meaning" />
      </label>
      {hint && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-brand/8 px-3 py-2 text-sm sm:col-span-2" data-testid="nb-hint">
          <Sparkles className="size-4 text-brand" aria-hidden />
          <span className="text-ink-soft">{hint.inNotebook ? a.already : a.fromDict}:</span>
          <b>{hint.lemma}</b>
          <span className="text-ink-faint">{hint.partOfSpeech.toLowerCase()}{hint.level ? ` · ${hint.level}` : ''}</span>
          <span>— {hint.meaning}</span>
          {!hint.inNotebook && (
            <button
              type="button"
              className="ml-auto rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-white"
              onClick={() => {
                setMeaning(hint.meaning);
                if (!example && hint.example) setExample(hint.example);
              }}
              data-testid="nb-use-hint"
            >
              {a.useDict}
            </button>
          )}
        </div>
      )}
      <label className="grid gap-1 text-sm font-medium sm:col-span-2">
        {a.example}
        <input className={field} value={example} onChange={(e) => setExample(e.target.value)} placeholder={a.examplePh} maxLength={500} data-testid="nb-example" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        {a.note}
        <input className={field} value={note} onChange={(e) => setNote(e.target.value)} placeholder={a.notePh} maxLength={1000} />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        <span>
          {a.tags} <span className="font-normal text-ink-faint">· {a.tagsHint}</span>
        </span>
        <input className={field} value={tags} onChange={(e) => setTags(e.target.value)} placeholder={a.tagsPh} data-testid="nb-tags" />
      </label>
      {error && (
        <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2" role="alert" data-testid="nb-error">
          {errText(error)}
        </p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" loading={pending} icon={initial ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />} data-testid="nb-save">
          {initial ? t.notebook.saveChanges : a.save}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t.notebook.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

/* ---------------- One entry ---------------- */

function Entry({ item, href }: { item: NotebookItem; href: (patch: Partial<NotebookQuery>) => string }) {
  const { t } = useI18n();
  const n = t.notebook;
  const router = useRouter();
  const speech = useSpeechSupported();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const due = item.status === 'NEW' || (item.nextReviewAt && item.nextReviewAt <= new Date().toISOString());

  if (editing)
    return (
      <li className="glass rounded-2xl border border-brand/40 p-4 sm:col-span-2">
        <EntryForm
          initial={item}
          onCancel={() => setEditing(false)}
          onDone={() => {
            setEditing(false);
            router.refresh();
          }}
        />
      </li>
    );

  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass flex flex-col rounded-2xl border border-line p-4" data-testid="nb-entry" data-term={item.term}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold leading-tight">{item.term}</p>
          {item.word && (
            <p className="text-xs text-ink-faint">
              {item.word.partOfSpeech.toLowerCase().replace('_', ' ')}
              {item.word.level ? ` · ${item.word.level}` : ''} · {n.inDict}
            </p>
          )}
        </div>
        {speech && (
          <button type="button" onClick={() => speakLines([{ text: item.term }], { rate: 0.85 })} aria-label={`${n.listen}: ${item.term}`} className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-surface-muted hover:text-brand">
            <Volume2 className="size-4" aria-hidden />
          </button>
        )}
        <button type="button" onClick={() => setEditing(true)} aria-label={n.edit} className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-surface-muted hover:text-ink" data-testid="nb-edit">
          <Pencil className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          disabled={pending}
          aria-label={n.delete}
          data-testid="nb-delete"
          className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-danger/10 hover:text-danger"
          onClick={() => {
            if (!window.confirm(fmt(n.confirmDelete, { term: item.term }))) return;
            start(async () => {
              const r = await deleteEntryAction(item.id);
              if (r.ok) router.refresh();
            });
          }}
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mt-2 text-sm font-medium text-brand-ink">{item.meaning}</p>
      {item.example && <p className="mt-1 text-sm italic text-ink-soft">“{item.example}”</p>}
      {item.note && <p className="mt-1 text-xs text-ink-faint">{item.note}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 text-xs">
        <Badge tone={STATUS_TONE[item.status]}>{n.status[item.status]}</Badge>
        {item.tags.map((tag) => (
          <Link key={tag} href={href({ tag })} className="rounded-full bg-surface-muted px-2 py-0.5 font-medium text-ink-soft hover:text-brand">
            #{tag}
          </Link>
        ))}
        <span className={cn('ml-auto', due ? 'font-semibold text-warning' : 'text-ink-faint')}>
          {due ? n.dueNow : item.nextReviewAt ? fmt(n.nextReview, { date: tashkentDate(item.nextReviewAt) }) : ''}
        </span>
      </div>
    </motion.li>
  );
}

/* ---------------- Page body ---------------- */

export function NotebookView({ list, query }: { list: NotebookList; query: NotebookQuery }) {
  const { t } = useI18n();
  const n = t.notebook;
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(query.q ?? '');
  const [adding, setAdding] = useState(list.stats.total === 0);

  const href = (patch: Partial<NotebookQuery>) => {
    const next = { ...query, ...patch };
    const sp = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]).toString();
    return `${pathname}${sp ? `?${sp}` : ''}`;
  };
  const stats = [
    { label: n.stats.total, value: list.stats.total, tone: 'text-ink' },
    { label: n.stats.due, value: list.stats.due, tone: 'text-warning' },
    { label: n.stats.learning, value: list.stats.learning, tone: 'text-brand' },
    { label: n.stats.mastered, value: list.stats.mastered, tone: 'text-success' },
  ];
  const statuses = [undefined, 'DUE', 'NEW', 'LEARNING', 'REVIEW', 'MASTERED'] as const;
  const filtered = !!(query.q || query.tag || query.status);

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="nb-stats">
        {stats.map((s) => (
          <div key={s.label} className="glass rounded-2xl border border-line p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{s.label}</p>
            <p className={cn('mt-1 font-display text-3xl font-extrabold tabular-nums', s.tone)}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {list.stats.due > 0 ? (
          <LinkButton href="/notebook-review" icon={<BookOpenCheck className="size-4" aria-hidden />} data-testid="nb-review">
            {fmt(n.review, { n: list.stats.due })}
          </LinkButton>
        ) : (
          <Button disabled icon={<BookOpenCheck className="size-4" aria-hidden />}>
            {n.reviewNone}
          </Button>
        )}
        <Button variant="secondary" onClick={() => setAdding((v) => !v)} icon={adding ? <X className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />} data-testid="nb-toggle-add">
          {n.add.title}
        </Button>
        {list.stats.total > 0 && (
          <a href="/api/notebook/export" download className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium text-ink-soft hover:bg-surface-muted hover:text-ink" data-testid="nb-export">
            <Download className="size-4" aria-hidden /> {n.export}
          </a>
        )}
      </div>

      <AnimatePresence initial={false}>
        {adding && (
          <motion.section initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="glass mt-4 rounded-3xl border border-line p-5">
              <h2 className="mb-3 font-display text-lg font-bold">{n.add.title}</h2>
              <EntryForm onDone={() => router.refresh()} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <form
          className="relative min-w-60 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            router.replace(href({ q: q.trim() || undefined }));
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={n.search} className={cn(field, 'h-10 pl-9')} data-testid="nb-search" />
        </form>
        <select
          value={query.sort ?? 'new'}
          onChange={(e) => router.replace(href({ sort: e.target.value === 'new' ? undefined : (e.target.value as NotebookQuery['sort']) }))}
          className={cn(fieldBase, 'h-10 w-full sm:w-52')}
          aria-label="sort"
          data-testid="nb-sort"
        >
          {(['new', 'az', 'due'] as const).map((s) => (
            <option key={s} value={s}>
              {n.sort[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {statuses.map((s) => (
          <Link
            key={s ?? 'all'}
            href={href({ status: s })}
            aria-current={query.status === s ? 'page' : undefined}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', query.status === s ? 'bg-ink text-surface' : 'bg-surface-muted text-ink-soft hover:text-ink')}
            data-testid={`nb-status-${s ?? 'ALL'}`}
          >
            {s ? n.status[s] : n.all}
          </Link>
        ))}
        {list.tags.length > 0 && <span className="mx-1 h-6 w-px bg-line" aria-hidden />}
        {list.tags.slice(0, 20).map((x) => (
          <Link
            key={x.tag}
            href={href({ tag: query.tag === x.tag ? undefined : x.tag })}
            aria-current={query.tag === x.tag ? 'page' : undefined}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold', query.tag === x.tag ? 'bg-brand text-white' : 'bg-brand/8 text-brand hover:bg-brand/15')}
            data-testid="nb-tag"
          >
            #{x.tag} <span className="opacity-60">{x.count}</span>
          </Link>
        ))}
      </div>

      {list.items.length ? (
        <motion.ul layout className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="nb-list">
          <AnimatePresence>
            {list.items.map((item) => (
              <Entry key={item.id} item={item} href={href} />
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <p className="mt-10 text-center text-sm text-ink-faint" data-testid="nb-empty">
          {filtered ? n.noMatch : n.empty}
        </p>
      )}
    </>
  );
}
