import { z } from 'zod';
import { CEFR_LEVELS, DAILY_GOAL_OPTIONS, LOCALES, THEMES } from './constants';

export const updatePreferencesSchema = z
  .object({
    locale: z.enum(LOCALES),
    theme: z.enum(THEMES),
    dailyGoalMinutes: z
      .number()
      .int()
      .refine((v) => (DAILY_GOAL_OPTIONS as readonly number[]).includes(v), 'dailyGoal.invalid'),
    targetLevel: z.enum(CEFR_LEVELS),
    dailyWordGoal: z.number().int().min(10, 'dailyWords.invalid').max(100, 'dailyWords.invalid'),
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'preferences.empty');
export type UpdatePreferencesDto = z.output<typeof updatePreferencesSchema>;
