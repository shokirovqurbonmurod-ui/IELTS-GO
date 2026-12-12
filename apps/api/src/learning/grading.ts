import { createHash } from 'node:crypto';
import { countWords, normalizeAnswer, type ClientQuestion, type ClientQuestionType, type I18nText } from '@ea/shared';

/** Question data as stored by the seed / admin (never sent to the browser). */
export type QuestionData = { answers?: string[]; answer?: string; minWords?: number } | null;
export interface GradableQuestion {
  id: string;
  type: string;
  data: unknown;
  explanation: string | null;
  explanationUz: string | null;
  explanationRu: string | null;
  options: { id: string; text: string; isCorrect: boolean }[];
}

const seededRank = (seed: string, v: string) => createHash('sha256').update(seed + v).digest('hex');

/** A question as the learner sees it: options in a stable shuffled order, no answers. */
export function toClientQuestion(q: { id: string; type: string; prompt: string; data: unknown; options: { id: string; text: string }[] }): ClientQuestion {
  const type = q.type as ClientQuestionType;
  const data = q.data as QuestionData;
  const base: ClientQuestion = { id: q.id, type, prompt: q.prompt };
  if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE_NOT_GIVEN') {
    base.options = [...q.options].map((o) => ({ id: o.id, text: o.text }));
    if (type === 'MULTIPLE_CHOICE') base.options.sort((a, b) => seededRank(q.id, a.id).localeCompare(seededRank(q.id, b.id)));
  }
  if (type === 'ORDERING' && data?.answer) {
    // Stable shuffle; guarantee the shown order differs from the answer.
    const words = data.answer.split(/\s+/);
    let tokens = [...words].sort((a, b) => seededRank(q.id, a).localeCompare(seededRank(q.id, b)));
    if (tokens.join(' ') === data.answer && tokens.length > 1) tokens = [...tokens.slice(1), tokens[0]!];
    base.tokens = tokens;
  }
  if (type === 'OPEN_WRITING') base.minWords = data?.minWords ?? 30;
  return base;
}

/** Scores one answer on the server. Shared by lesson exercises and the test centre. */
export function gradeQuestion(q: GradableQuestion, value: string | null): { correct: boolean; expected?: string; explanation?: I18nText } {
  const data = q.data as QuestionData;
  const explanation: I18nText | undefined = q.explanation
    ? { en: q.explanation, uz: q.explanationUz ?? q.explanation, ru: q.explanationRu ?? q.explanation }
    : undefined;
  let correct = false;
  let expected: string | undefined;
  switch (q.type) {
    case 'MULTIPLE_CHOICE':
    case 'TRUE_FALSE_NOT_GIVEN': {
      const right = q.options.find((o) => o.isCorrect);
      correct = !!right && value === right.id;
      expected = right?.text;
      break;
    }
    case 'GAP_FILL': {
      const accepted = (data?.answers ?? []).map(normalizeAnswer);
      correct = value != null && accepted.includes(normalizeAnswer(value));
      expected = data?.answers?.[0];
      break;
    }
    case 'ORDERING': {
      correct = value != null && !!data?.answer && normalizeAnswer(value) === normalizeAnswer(data.answer);
      expected = data?.answer;
      break;
    }
    case 'OPEN_WRITING':
      correct = value != null && countWords(value) >= (data?.minWords ?? 30);
      break;
    case 'SPEAKING_RESPONSE':
      correct = value === 'done';
      break;
  }
  return { correct, expected, explanation };
}
