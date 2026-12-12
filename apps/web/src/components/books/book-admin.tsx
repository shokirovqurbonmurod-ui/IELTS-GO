'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Eye, EyeOff, FileUp, Trash2 } from 'lucide-react';
import { BOOK_SHELVES, CEFR_LEVELS, type AdminBook, type CefrLevel, type CreateBookDto, type ShelfCategory } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { bookStatusAction, createBookAction } from '@/app/(student)/admin/books/actions';

const MAX_WIDTH = 1600;
const MAX_BYTES = 3.8 * 1024 * 1024;

const SHELF_KEYS = Object.keys(BOOK_SHELVES) as (keyof typeof BOOK_SHELVES)[];

async function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const encode = (type: string, q: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, q));
  let blob = await encode('image/webp', 0.82);
  // Browsers without WebP encoding return PNG; use JPEG instead to keep pages small.
  if (!blob || blob.type !== 'image/webp' || blob.size > MAX_BYTES) blob = await encode('image/jpeg', 0.8);
  if (blob && blob.size > MAX_BYTES) blob = await encode('image/jpeg', 0.6);
  if (!blob) throw new Error('book.badImage');
  return blob;
}

/** Yields every page of a PDF or a set of images as a compressed page image (all in the browser). */
async function* pagesFrom(files: File[]): AsyncGenerator<{ n: number; total: number; blob: Blob }> {
  const first = files[0]!;
  if (first.type === 'application/pdf' || first.name.toLowerCase().endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const task = pdfjs.getDocument({ data: new Uint8Array(await first.arrayBuffer()) });
    const doc = await task.promise;
    try {
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(3, MAX_WIDTH / base.width) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport }).promise;
        yield { n, total: doc.numPages, blob: await canvasToBlob(canvas) };
        page.cleanup();
      }
    } finally {
      await task.destroy();
    }
    return;
  }
  const images = files
    .filter((f) => /^image\/(png|jpe?g|webp)$/.test(f.type))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  for (let i = 0; i < images.length; i++) {
    const bmp = await createImageBitmap(images[i]!);
    const scale = Math.min(1, MAX_WIDTH / bmp.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    yield { n: i + 1, total: images.length, blob: await canvasToBlob(canvas) };
  }
}

function ErrorNote({ code }: { code?: string }) {
  const { t } = useI18n();
  if (!code) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
      {(t.errors as Record<string, string>)[code] ?? t.errors.unknown}
    </p>
  );
}

export function BookAdmin({ books }: { books: AdminBook[] }) {
  const { t } = useI18n();
  const a = t.books.admin;
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [done, setDone] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const pickFor = (id: string) => {
    setTarget(id);
    setError(undefined);
    setDone(undefined);
    fileInput.current?.click();
  };

  const upload = async (files: File[]) => {
    if (!target || !files.length) return;
    setError(undefined);
    let count = 0;
    try {
      for await (const { n, total, blob } of pagesFrom(files)) {
        setProgress({ label: fmt(a.uploading, { n, total }), pct: ((n - 0.5) / total) * 100 });
        const res = await fetch(`/api/admin/books/${target}/pages/${n}`, { method: 'PUT', body: blob, headers: { 'content-type': blob.type } });
        if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { code?: string }).code ?? 'unknown');
        count = n;
      }
      setDone(fmt(a.uploaded, { n: count }));
    } catch (e) {
      setError(e instanceof Error && e.message.includes('.') ? e.message : 'book.badImage');
    } finally {
      setProgress(null);
      if (fileInput.current) fileInput.current.value = '';
      router.refresh();
    }
  };

  const status = (id: string, action: 'publish' | 'unpublish' | 'delete') =>
    startTransition(async () => {
      if (action === 'delete' && !window.confirm(a.confirmDelete)) return;
      setError(undefined);
      const res = await bookStatusAction(id, action);
      if (!res.ok) setError(res.error);
      router.refresh();
    });

  return (
    <>
      <div className="mt-5 flex gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <p>
          <span className="font-semibold text-ink">{a.rulesTitle}: </span>
          <span className="text-ink-soft">{a.rules}</span>
        </p>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp"
        multiple
        hidden
        data-testid="book-file"
        onChange={(e) => void upload([...(e.target.files ?? [])])}
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <NewBookForm
            onCreated={(id) => {
              router.refresh();
              pickFor(id);
            }}
          />
        </div>

        <Card className="lg:col-span-3">
          <CardHeader title={a.books} subtitle={a.fileHint} />
          {progress && (
            <div className="mb-4" role="status">
              <p className="text-sm font-medium text-ink">{progress.label}</p>
              <ProgressBar value={progress.pct} className="mt-2" label={progress.label} />
            </div>
          )}
          {done && <p className="mb-4 rounded-xl bg-success/10 px-4 py-3 text-sm font-medium text-success">{done}</p>}
          <ErrorNote code={error} />
          {!books.length ? (
            <p className="text-sm text-ink-faint">{a.none}</p>
          ) : (
            <ul className="divide-y divide-line" data-testid="admin-books">
              {books.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{b.title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-faint">
                      <Badge tone={b.status === 'PUBLISHED' ? 'success' : 'neutral'}>{a.status[b.status]}</Badge>
                      <span>{t.books.shelves[SHELF_KEYS.find((k) => BOOK_SHELVES[k] === b.category)!].title}</span>
                      {b.level && <span>· {b.level}</span>}
                      <span>· {fmt(t.books.pages, { n: b.pageCount })}</span>
                      <span>· {b.licenseStatus === 'ORIGINAL' ? t.books.original : `${t.books.licensed}: ${b.licenseReference ?? ''}`}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <Button size="sm" variant="secondary" icon={<FileUp className="size-4" />} onClick={() => pickFor(b.id)} disabled={!!progress}>
                      {a.chooseFile}
                    </Button>
                    {b.pageCount > 0 && (
                      <Link href={`/read/${b.id}`} className="inline-flex h-9 items-center rounded-xl px-3 text-sm font-medium text-ink-soft hover:bg-surface-muted">
                        {a.open}
                      </Link>
                    )}
                    {b.status === 'PUBLISHED' ? (
                      <Button size="sm" variant="ghost" icon={<EyeOff className="size-4" />} onClick={() => status(b.id, 'unpublish')} disabled={pending}>
                        {a.unpublish}
                      </Button>
                    ) : (
                      <Button size="sm" icon={<Eye className="size-4" />} onClick={() => status(b.id, 'publish')} disabled={pending || !b.pageCount || !!progress}>
                        {a.publish}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" aria-label={a.delete} icon={<Trash2 className="size-4" />} onClick={() => status(b.id, 'delete')} disabled={pending || !!progress} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function NewBookForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { t } = useI18n();
  const a = t.books.admin;
  const [license, setLicense] = useState<'ORIGINAL' | 'LICENSED'>('ORIGINAL');
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const input = 'mt-1 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-brand';

  const submit = (fd: FormData) =>
    startTransition(async () => {
      setError(undefined);
      const level = String(fd.get('level') || '');
      const dto: CreateBookDto = {
        title: String(fd.get('title') ?? ''),
        category: String(fd.get('category')) as ShelfCategory,
        level: (level || null) as CefrLevel | null,
        description: String(fd.get('description') ?? '') || undefined,
        publisher: String(fd.get('publisher') ?? '') || undefined,
        licenseStatus: license,
        licenseReference: String(fd.get('licenseReference') ?? '') || undefined,
        rightsConfirmed: (fd.get('rights') === 'on') as true,
      };
      const res = await createBookAction(dto);
      if (res.ok) onCreated(res.data.id);
      else setError(res.error);
    });

  return (
    <Card>
      <CardHeader title={a.newBook} />
      <form action={submit} className="space-y-3" data-testid="new-book">
        <label className="block text-sm font-medium text-ink">
          {a.titleField}
          <input name="title" required minLength={2} maxLength={200} className={input} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-ink">
            {a.category}
            <select name="category" className={input} defaultValue="STUDENT_BOOK">
              {SHELF_KEYS.map((k) => (
                <option key={k} value={BOOK_SHELVES[k]}>
                  {t.books.shelves[k].title}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-ink">
            {a.level}
            <select name="level" className={input} defaultValue="A1">
              <option value="">{a.noLevel}</option>
              {CEFR_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="text-sm font-medium text-ink">{a.license}</legend>
          <div className="mt-1 space-y-1.5">
            {(['ORIGINAL', 'LICENSED'] as const).map((v) => (
              <label key={v} className={cn('flex cursor-pointer items-start gap-2 rounded-xl border px-3 py-2 text-sm', license === v ? 'border-brand bg-brand/5' : 'border-line')}>
                <input type="radio" name="license" value={v} checked={license === v} onChange={() => setLicense(v)} className="mt-0.5" />
                {v === 'ORIGINAL' ? a.licenseOriginal : a.licenseLicensed}
              </label>
            ))}
          </div>
        </fieldset>
        {license === 'LICENSED' && (
          <label className="block text-sm font-medium text-ink">
            {a.licenseRef}
            <input name="licenseReference" required minLength={3} maxLength={200} className={input} />
          </label>
        )}
        <label className="block text-sm font-medium text-ink">
          {a.publisher}
          <input name="publisher" maxLength={120} className={input} />
        </label>
        <label className="block text-sm font-medium text-ink">
          {a.description}
          <textarea name="description" maxLength={2000} rows={2} className={input} />
        </label>
        <label className="flex items-start gap-2 text-sm text-ink-soft">
          <input type="checkbox" name="rights" required className="mt-0.5" />
          {a.rights}
        </label>
        <Button type="submit" loading={pending} className="w-full" icon={<FileUp className="size-4" />}>
          {a.create}
        </Button>
        <ErrorNote code={error} />
      </form>
    </Card>
  );
}
