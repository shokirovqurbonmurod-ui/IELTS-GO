# 2. Database architecture

* **Source of truth:** `packages/database/prisma/schema.prisma` (Prisma 7, PostgreSQL 16).
* **Migrations:** `packages/database/prisma/migrations/` — the init migration also contains hand-written `CHECK` constraints (score ranges, IELTS band 0–9, "exercise has exactly one parent", etc.).
* **Seed:** `packages/database/prisma/seed.ts` — reference data always; demo data only if `SEED_DEMO_DATA=true` (refuses in production).

## Domains (≈60 tables)
| Domain | Tables |
|---|---|
| Identity & access | users, profiles, roles, permissions, role_permissions, user_roles, refresh_tokens, audit_logs |
| Curriculum | levels, courses, books, units, lessons, lesson_contents, lesson_words, lesson_grammar |
| Question bank & exercises | exercises, questions, question_options, exercise_questions |
| Vocabulary | vocabulary_words, word_translations, pronunciations, word_examples, word_collocations, word_relations, vocabulary_lists, vocabulary_list_items, student_words (SRS) |
| Skills content | grammar_topics, audio_assets, reading_passages, listening_tasks, speaking_tasks, writing_tasks |
| Activity & progress | enrollments, lesson_progress, exercise_attempts, study_sessions, daily_activity, skill_scores, bookmarks, notes |
| Exams | exams, exam_sections, exam_section_questions, exam_schedules, exam_attempts, exam_answers, ielts_assessments |
| Submissions & AI | writing_submissions, speaking_attempts, ai_feedback, ai_conversations, ai_messages, ai_usage, learner_memories |
| Gamification | xp_events (append-only ledger), achievements, user_achievements, certificates |
| Teaching | classes, class_members, assignments, assignment_submissions, attendance |
| Billing & comms | plans, subscriptions, payments, notifications |

## Core ERD
```mermaid
erDiagram
  USERS ||--|| PROFILES : has
  USERS ||--o{ USER_ROLES : has
  ROLES ||--o{ USER_ROLES : grants
  ROLES ||--o{ ROLE_PERMISSIONS : includes
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : in
  USERS ||--o{ REFRESH_TOKENS : owns
  LEVELS ||--o{ COURSES : groups
  LEVELS ||--o{ BOOKS : targets
  COURSES ||--o{ UNITS : contains
  BOOKS |o--o{ UNITS : "maps to"
  UNITS ||--o{ LESSONS : contains
  LESSONS ||--o{ LESSON_CONTENTS : "ordered blocks"
  LESSONS ||--o{ EXERCISES : has
  EXERCISES ||--o{ EXERCISE_QUESTIONS : uses
  QUESTIONS ||--o{ EXERCISE_QUESTIONS : "in"
  QUESTIONS ||--o{ QUESTION_OPTIONS : has
  VOCABULARY_WORDS ||--o{ WORD_TRANSLATIONS : "uz / ru"
  VOCABULARY_WORDS ||--o{ PRONUNCIATIONS : "UK / US IPA"
  USERS ||--o{ STUDENT_WORDS : "SRS state"
  VOCABULARY_WORDS ||--o{ STUDENT_WORDS : tracked
  USERS ||--o{ ENROLLMENTS : joins
  COURSES ||--o{ ENROLLMENTS : has
  USERS ||--o{ LESSON_PROGRESS : tracks
  LESSONS ||--o{ LESSON_PROGRESS : "tracked by"
  EXAMS ||--o{ EXAM_SECTIONS : has
  EXAM_SECTIONS ||--o{ EXAM_SECTION_QUESTIONS : draws
  QUESTIONS ||--o{ EXAM_SECTION_QUESTIONS : "in"
  USERS ||--o{ EXAM_ATTEMPTS : takes
  EXAM_ATTEMPTS ||--o{ EXAM_ANSWERS : contains
  EXAM_ATTEMPTS ||--o| IELTS_ASSESSMENTS : "band estimate"
  USERS ||--o{ WRITING_SUBMISSIONS : writes
  WRITING_SUBMISSIONS ||--o{ AI_FEEDBACK : receives
  USERS ||--o{ AI_CONVERSATIONS : has
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
  USERS ||--o{ XP_EVENTS : earns
  USERS ||--o{ DAILY_ACTIVITY : "daily rollup"
```

## Key design decisions
* **CEFR ≠ IELTS.** `CefrLevel` enum and `ielts_assessments` bands are separate scales; nothing converts one into the other automatically.
* **Question bank is shared.** A `question` can live in an exercise and be drawn into exams (`exam_sections.draw_count` + `draw_filter` for randomized tests). `exam_attempts.question_order` freezes what was served, so review is reproducible.
* **XP is a ledger**, not a counter: `xp_events` is append-only with `UNIQUE(user, reason, source_type, source_id)` → the same lesson can't be rewarded twice; nobody can "set" XP.
* **Daily rollup** (`daily_activity`) makes streaks, goals and weekly charts one indexed query.
* **Copyright gate:** `books.license_status` ∈ ORIGINAL / LICENSED / REFERENCE_ONLY / EXTERNAL_LINK; `audio_assets.license_status` and `transcript_allowed` gate playback/transcripts.
* **Privacy:** speaking audio has `audio_expires_at` for a retention job; AI memory is curated facts (`learner_memories`) the student can view/delete, not raw logs.
* **Money** is stored as integers in minor units; payments are unique per `(provider, provider_txn_id)` for idempotent webhooks.

## Indexes & integrity
Every FK is indexed; hot paths have composite indexes (`student_words(user_id, next_review_at)`, `lesson_progress(user_id, last_activity_at)`, `notifications(user_id, read_at, created_at)`, GIN on `questions.tags`). Deletes are explicit: user data cascades on account deletion; content referenced by student history uses `RESTRICT`/`SET NULL`.

## Row-level security strategy
Phase 1 enforces tenancy in the API layer: every query in a student-facing service is scoped by `user_id` from the verified JWT (never from the request body). The DB user used by the API is not a superuser. When B2B "Academy" tenants arrive (Phase 6) we add PostgreSQL RLS policies on per-student tables (`SET app.user_id` per transaction) as defence-in-depth, plus an `organization_id` column on classes.
