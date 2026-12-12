import type { I18nText } from "@ea/shared";
import type { SeedQuestion } from "./a1-course";

/** Short builders for original course content. */
export const t = (en: string, uz: string, ru: string): I18nText => ({ en, uz, ru });
export const mc = (prompt: string, options: string[], answer: number, explain?: I18nText): SeedQuestion => ({ type: "MULTIPLE_CHOICE", prompt, options, answer, explain });
export const gap = (prompt: string, answers: string[], explain?: I18nText): SeedQuestion => ({ type: "GAP_FILL", prompt, answers, explain });
export const tf = (prompt: string, answer: "True" | "False" | "Not given", explain?: I18nText): SeedQuestion => ({ type: "TRUE_FALSE_NOT_GIVEN", prompt, answer, explain });
export const order = (answer: string): SeedQuestion => ({ type: "ORDERING", prompt: "Put the words in the correct order.", answer });

