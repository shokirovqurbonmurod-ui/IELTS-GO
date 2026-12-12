import { BookMarked, BookOpen, Flame, Footprints, Gauge, GraduationCap, Library, Medal, Target, Trophy, Zap } from 'lucide-react';

const ICONS = { footprints: Footprints, gauge: Gauge, flame: Flame, 'book-open': BookOpen, trophy: Trophy, target: Target, zap: Zap, medal: Medal, library: Library, 'graduation-cap': GraduationCap, 'book-marked': BookMarked } as const;

export function BadgeIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Trophy;
  return <Icon className={className} aria-hidden />;
}
