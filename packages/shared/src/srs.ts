/**
 * Spaced repetition scheduler (SM-2 variant, as used by Anki-style systems).
 * Grade: 0 = again (forgot), 1 = hard, 2 = good, 3 = easy.
 * Implemented in Phase 1 so the vocabulary data model is final; UI arrives in Phase 2.
 */
export interface SrsState {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
}

export type SrsGrade = 0 | 1 | 2 | 3;

export const INITIAL_SRS_STATE: SrsState = { repetitions: 0, intervalDays: 0, easeFactor: 2.5 };

export function scheduleReview(state: SrsState, grade: SrsGrade): SrsState {
  const quality = [1, 3, 4, 5][grade]!; // map to SM-2 0..5 scale
  let { repetitions, intervalDays, easeFactor } = state;

  if (grade === 0) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = grade === 1 ? 3 : 6;
    else intervalDays = Math.round(intervalDays * easeFactor * (grade === 1 ? 0.8 : grade === 3 ? 1.3 : 1));
  }
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  return { repetitions, intervalDays, easeFactor: Math.round(easeFactor * 100) / 100 };
}
