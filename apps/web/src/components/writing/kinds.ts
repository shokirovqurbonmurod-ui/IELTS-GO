import { BarChart3, FileText, Mail, PenLine, Sparkles, Type } from 'lucide-react';
import type { WritingKind } from '@ea/shared';

export const KIND_LOOK: Record<WritingKind, { tone: string; icon: typeof PenLine }> = {
  SENTENCE: { tone: 'from-emerald-500/25 to-teal-500/5', icon: Type },
  PARAGRAPH: { tone: 'from-sky-500/25 to-cyan-500/5', icon: FileText },
  EMAIL: { tone: 'from-amber-500/25 to-orange-500/5', icon: Mail },
  ESSAY: { tone: 'from-violet-500/25 to-indigo-500/5', icon: PenLine },
  IELTS_TASK1: { tone: 'from-rose-500/25 to-pink-500/5', icon: BarChart3 },
  IELTS_TASK2: { tone: 'from-fuchsia-500/25 to-purple-500/5', icon: Sparkles },
};
