/**
 * IELTS GO — A2 Elementary course. ORIGINAL content written for this platform.
 * Same unit pattern as A1: words, grammar, reading, listening, speaking, writing, practice, unit test.
 */
import type { SeedCourse } from "./a1-course";
import { a2unit1, a2unit2 } from "./a2-units-1-2";
import { a2unit3, a2unit4 } from "./a2-units-3-4";

export const A2_COURSE: SeedCourse = {
  slug: "a2-elementary",
  level: "A2",
  title: "A2 Elementary",
  description: "Original IELTS GO course after A1: talk about the past, what is happening now, compare places and plan the future.",
  units: [a2unit1, a2unit2, a2unit3, a2unit4],
};
