/** Interface languages (UI). Independent from the language being studied (always English). */
export const LOCALES = ['en', 'uz', 'ru'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'uz';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  uz: "O'zbekcha",
  ru: 'Русский',
};

/** CEFR levels covered by the curriculum. Kept separate from IELTS bands on purpose. */
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const CEFR_LEVEL_NAMES: Record<CefrLevel, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper-Intermediate',
  C1: 'Advanced',
};

/** Built-in (system) roles. Their permissions are reset by the seed; admins add custom roles in the role builder. */
export const ROLES = ['STUDENT', 'TEACHER', 'MENTOR', 'CURATOR', 'CONTENT_MANAGER', 'FINANCE', 'MARKETING', 'ADMIN', 'SUPER_ADMIN'] as const;
export type RoleName = (typeof ROLES)[number];

export const SKILLS = ['GRAMMAR', 'VOCABULARY', 'READING', 'LISTENING', 'SPEAKING', 'WRITING'] as const;
export type Skill = (typeof SKILLS)[number];

export const THEMES = ['light', 'dark', 'system'] as const;
export type ThemePreference = (typeof THEMES)[number];

/** Daily study goal presets in minutes. */
export const DAILY_GOAL_OPTIONS = [10, 20, 30, 45, 60] as const;
