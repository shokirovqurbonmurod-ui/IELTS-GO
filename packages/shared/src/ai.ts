import { z } from 'zod';
import { CEFR_LEVELS, type CefrLevel } from './constants';

/* --------------------------------- AI teacher --------------------------------- */

export const AI_AGENTS = ['GENERAL_TUTOR', 'GRAMMAR_TEACHER', 'VOCABULARY_TEACHER', 'SPEAKING_COACH', 'WRITING_COACH', 'IELTS_COACH'] as const;
export type AiAgentKey = (typeof AI_AGENTS)[number];
/** Longest message a learner can send (characters). */
export const AI_MESSAGE_MAX = 2000;

export const aiStartSchema = z.object({ agent: z.enum(AI_AGENTS) });
export const aiMessageSchema = z.object({ content: z.string().trim().min(1, 'ai.empty').max(AI_MESSAGE_MAX, 'ai.tooLong') });
export type AiMessageDto = z.infer<typeof aiMessageSchema>;

export interface AiStatus {
  /** False until the server has an AI key configured. */
  available: boolean;
  limit: number;
  used: number;
}
export interface AiConversationSummary {
  id: string;
  agent: AiAgentKey;
  title: string | null;
  updatedAt: string;
  messages: number;
}
export interface AiChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
}
export interface AiConversationView extends AiConversationSummary {
  items: AiChatMessage[];
}
export interface AiReply {
  message: AiChatMessage;
  status: AiStatus;
}

/* ------------------------------- Speaking studio ------------------------------- */

export const speakingQuerySchema = z.object({
  level: z.enum(CEFR_LEVELS).optional(),
  part: z.enum(['1', '2', '3', 'general']).optional(),
});
export type SpeakingQuery = z.infer<typeof speakingQuerySchema>;

export const speakingSubmitSchema = z.object({
  transcript: z.string().trim().min(1, 'speaking.empty').max(6000, 'speaking.tooLong'),
  durationSec: z.number().int().min(3, 'speaking.tooShort').max(900),
  /** Ask the AI for feedback (uses one AI message from the daily limit). */
  feedback: z.boolean().default(true),
});
export type SpeakingSubmitDto = z.input<typeof speakingSubmitSchema>;

export interface SpeakingTaskView {
  id: string;
  title: string;
  prompt: string;
  ieltsPart: number | null;
  cueCard: string[] | null;
  level: CefrLevel;
  prepSeconds: number;
  speakSeconds: number;
  attempts: number;
  best: number | null;
}

/** Measured from the transcript alone: no AI, always available. */
export interface SpeakingMetrics {
  words: number;
  wpm: number;
  uniqueWords: number;
  /** distinct words / words, 0..1 */
  variety: number;
  sentences: number;
  avgSentence: number;
  fillers: number;
  longWords: number;
}

export interface SpeakingFeedback {
  summary: string;
  /** IELTS-style band (0–9) for IELTS tasks, otherwise null. Always an estimate. */
  band: number | null;
  cefr: CefrLevel | null;
  criteria: { key: 'fluency' | 'vocabulary' | 'grammar' | 'coherence'; score: number; comment: string }[];
  corrections: { original: string; corrected: string; why: string }[];
  vocabulary: { basic: string; better: string; example: string }[];
  improved: string;
}

export interface SpeakingAttemptView {
  id: string;
  taskId: string | null;
  taskTitle: string | null;
  transcript: string;
  durationSec: number;
  createdAt: string;
  metrics: SpeakingMetrics;
  feedback: SpeakingFeedback | null;
  /** Why there is no feedback: AI off, daily limit, or the learner skipped it. */
  feedbackNote: 'unavailable' | 'limit' | 'skipped' | 'failed' | null;
  xp: number;
}

const FILLERS = ['um', 'uh', 'er', 'erm', 'hmm', 'you know', 'i mean', 'actually', 'basically'];

/** Plain-text speaking metrics. Shared so the browser can show them live while you speak. */
export function speakingMetrics(transcript: string, durationSec: number): SpeakingMetrics {
  const text = transcript.toLowerCase();
  const words = text.match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
  const sentences = transcript.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length || (words.length ? 1 : 0);
  const fillers = FILLERS.reduce((n, f) => n + (text.match(new RegExp(`\\b${f}\\b`, 'g'))?.length ?? 0), 0);
  const unique = new Set(words).size;
  return {
    words: words.length,
    wpm: durationSec > 0 ? Math.round((words.length / durationSec) * 60) : 0,
    uniqueWords: unique,
    variety: words.length ? Math.round((unique / words.length) * 100) / 100 : 0,
    sentences,
    avgSentence: sentences ? Math.round((words.length / sentences) * 10) / 10 : 0,
    fillers,
    longWords: words.filter((w) => w.length >= 7).length,
  };
}
