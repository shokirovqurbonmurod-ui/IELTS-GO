import { apiRaw } from '@/lib/api';

const UUID = /^[0-9a-f-]{36}$/i;

/** Streams one page image for the in-app reader. Never cached, never offered as a download. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  if (!UUID.test(id) || !/^\d{1,4}$/.test(n)) return new Response(null, { status: 404 });
  const res = await apiRaw(`/books/${id}/pages/${n}`);
  if (!res.ok) return new Response(null, { status: res.status === 401 ? 401 : 404 });
  return new Response(res.body, {
    headers: {
      'content-type': res.headers.get('content-type') ?? 'image/webp',
      'cache-control': 'private, no-store, max-age=0',
      'content-disposition': 'inline',
      'x-content-type-options': 'nosniff',
      'x-robots-tag': 'noindex, noimageindex',
    },
  });
}
