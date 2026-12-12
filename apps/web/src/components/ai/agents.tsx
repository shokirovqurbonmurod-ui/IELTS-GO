import { BookA, GraduationCap, MessageCircle, PenLine, Sparkles, Type } from 'lucide-react';
import type { AiAgentKey } from '@ea/shared';

export const AGENT_LOOK: Record<AiAgentKey, { icon: typeof Sparkles; tone: string }> = {
  GENERAL_TUTOR: { icon: Sparkles, tone: 'from-indigo-500 to-violet-500' },
  GRAMMAR_TEACHER: { icon: Type, tone: 'from-sky-500 to-blue-600' },
  VOCABULARY_TEACHER: { icon: BookA, tone: 'from-emerald-500 to-teal-600' },
  SPEAKING_COACH: { icon: MessageCircle, tone: 'from-amber-500 to-orange-600' },
  WRITING_COACH: { icon: PenLine, tone: 'from-rose-500 to-pink-600' },
  IELTS_COACH: { icon: GraduationCap, tone: 'from-slate-600 to-slate-900' },
};
