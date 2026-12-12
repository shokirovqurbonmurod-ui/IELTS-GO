import { cn } from '@/lib/cn';

const GRADIENTS: Record<string, string> = {
  A1: 'from-sky-500 via-indigo-500 to-violet-600',
  A2: 'from-emerald-500 via-teal-500 to-cyan-600',
  B1: 'from-amber-500 via-orange-500 to-rose-500',
  B2: 'from-fuchsia-500 via-purple-500 to-indigo-600',
  C1: 'from-slate-700 via-slate-800 to-zinc-900',
};

/** A generated cover: no images, so it is always ours and always sharp. */
export function CourseCover({ level, title, kind, className, large }: { level: string; title: string; kind: string; className?: string; large?: boolean }) {
  return (
    <div className={cn('relative isolate flex aspect-[3/4] flex-col overflow-hidden rounded-xl bg-gradient-to-br p-4 text-white shadow-lg', GRADIENTS[level] ?? GRADIENTS.A1, large && 'p-8', className)}>
      <div aria-hidden className="absolute -right-10 -top-10 -z-10 size-40 rounded-full bg-white/15 blur-sm" />
      <div aria-hidden className="absolute -bottom-16 -left-10 -z-10 size-48 rounded-full bg-black/10" />
      <div aria-hidden className="absolute inset-y-0 left-0 w-2 bg-black/15" />
      <span className={cn('font-display font-black tracking-tight', large ? 'text-xl' : 'text-sm')}>IELTS GO</span>
      <span className={cn('mt-auto font-display font-black leading-none opacity-95', large ? 'text-8xl' : 'text-5xl')}>{level}</span>
      <span className={cn('mt-2 font-display font-semibold leading-tight', large ? 'text-2xl' : 'text-sm')}>{title}</span>
      <span className={cn('mt-1 font-medium uppercase tracking-widest opacity-80', large ? 'text-sm' : 'text-[10px]')}>{kind}</span>
    </div>
  );
}
