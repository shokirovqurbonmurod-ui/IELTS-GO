/** Formatting shared by server and client components (no 'use client' so servers can call it). */

/** dd.mm.yyyy in Tashkent time. */
export function tashkentDate(iso: string) {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString().slice(0, 10);
  const [y, m, day] = d.split('-');
  return `${day}.${m}.${y}`;
}

/** dd.mm.yyyy hh:mm in Tashkent time. */
export function tashkentDateTime(iso: string) {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString();
  return `${tashkentDate(iso)} ${d.slice(11, 16)}`;
}

/** 1 344 000 */
export function sum(n: number) {
  return Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');
}
