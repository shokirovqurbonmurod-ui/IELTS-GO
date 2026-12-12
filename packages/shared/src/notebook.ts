import { z } from 'zod';
import { REVIEW_GRADES } from './study';

/** A learner's own vocabulary notebook (words and phrases they collect themselves). */
export const NOTEBOOK_LIMIT = 2000;
export const NOTEBOOK_STATUSES = ['NEW', 'LEARNING', 'REVIEW', 'MASTERED'] as const;
export type NotebookStatus = (typeof NOTEBOOK_STATUSES)[number];

const tag = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .transform((s) => s.toLowerCase().replace(/^#/, ''));

export const notebookEntrySchema = z.object({
  term: z.string().trim().min(1, 'notebook.term').max(120, 'notebook.term'),
  meaning: z.string().trim().min(1, 'notebook.meaning').max(500, 'notebook.meaning'),
  example: z.string().trim().max(500).optional().nullable(),
  note: z.string().trim().max(1000).optional().nullable(),
  tags: z.array(tag).max(8, 'notebook.tags').optional(),
});
export type NotebookEntryDto = z.infer<typeof notebookEntrySchema>;
export const notebookPatchSchema = notebookEntrySchema.partial();
export type NotebookPatchDto = z.infer<typeof notebookPatchSchema>;

export const notebookQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(30).optional(),
  status: z.enum([...NOTEBOOK_STATUSES, 'DUE']).optional(),
  sort: z.enum(['new', 'az', 'due']).optional(),
});
export type NotebookQuery = z.infer<typeof notebookQuerySchema>;

export const notebookReviewSchema = z.object({ grade: z.enum(REVIEW_GRADES, 'vocab.grade') });

export interface NotebookItem {
  id: string;
  term: string;
  meaning: string;
  example: string | null;
  note: string | null;
  tags: string[];
  status: NotebookStatus;
  /** Linked IELTS GO dictionary word, when the term exists there. */
  word: { id: string; partOfSpeech: string; level: string | null } | null;
  nextReviewAt: string | null;
  lapses: number;
  createdAt: string;
}

export interface NotebookStats {
  total: number;
  due: number;
  new: number;
  learning: number;
  mastered: number;
}

export interface NotebookList {
  items: NotebookItem[];
  stats: NotebookStats;
  tags: { tag: string; count: number }[];
  limit: number;
}

/** Dictionary suggestion while typing a new word. */
export interface NotebookLookup {
  wordId: string;
  lemma: string;
  partOfSpeech: string;
  level: string | null;
  meaning: string;
  example: string | null;
  inNotebook: boolean;
}

export interface NotebookReviewResult {
  item: NotebookItem;
  xp: number;
}
