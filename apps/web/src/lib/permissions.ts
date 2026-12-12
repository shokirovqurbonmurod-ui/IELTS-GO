import 'server-only';
import { notFound } from 'next/navigation';
import { requireUser } from './session';

/** Server pages: 404 (not 403) for users without the permission, so admin pages are not advertised. */
export async function requirePermission(permission: string) {
  const user = await requireUser();
  if (!user.permissions.includes(permission)) notFound();
  return user;
}
