import { apiRaw } from '@/lib/api';

const UUID = /^[0-9a-f-]{36}$/i;
const TYPES = ['image/webp', 'image/jpeg', 'image/png'];

/** Admin page upload: forwards one page image to the API (which checks permission, type and size). */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const type = req.headers.get('content-type') ?? '';
  if (!UUID.test(id) || !/^\d{1,4}$/.test(n) || !TYPES.includes(type)) {
    return Response.json({ code: 'book.badImage' }, { status: 400 });
  }
  const body = await req.arrayBuffer();
  const res = await apiRaw(`/admin/books/${id}/pages/${n}`, { method: 'PUT', body, headers: { 'content-type': type } });
  const data = await res.json().catch(() => ({}));
  return Response.json(data, { status: res.status });
}
