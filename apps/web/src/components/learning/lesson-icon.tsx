import { BookA, BookOpen, ClipboardCheck, Dumbbell, Headphones, Mic, PenLine, Type } from 'lucide-react';
import type { LessonKind } from '@ea/shared';

const ICONS = {
  VOCABULARY: BookA,
  GRAMMAR: Type,
  READING: BookOpen,
  LISTENING: Headphones,
  SPEAKING: Mic,
  WRITING: PenLine,
  WORKBOOK: Dumbbell,
  REVIEW: ClipboardCheck,
} as const;

export function LessonIcon({ type, className }: { type: LessonKind; className?: string }) {
  const Icon = ICONS[type] ?? BookOpen;
  return <Icon className={className} aria-hidden />;
}
