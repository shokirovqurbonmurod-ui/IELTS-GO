# Roadmap & status

Legend: ✅ done & tested · 🟡 schema ready, feature not built · ⬜ not started

## Product stages (order agreed in `PRODUCT_DECISIONS.md`)
1. ✅ **Landing**: Apple-glass landing in UZ/RU/EN, pricing from shared plan config, no invented stats.
2. 🟡 **Platform interior + placement test**:
   - ✅ Onboarding (goal → target level / IELTS band → daily words 10–100 + minutes), saved to the profile; new users are routed there after sign-up.
   - ✅ Placement test v1: 40 original items (8 per level), staged A1→C1, 6 questions per level, pass mark 4/6, stops at the first failed level, 40-minute limit, server-side grading (answers never sent to the browser), resumable, retakeable; result stored as an *estimate* and sets `current_level`.
   - ✅ Mobile bottom tab bar; daily-words setting in Settings; dashboard links to the test.
   - ⬜ Telegram / Google / SMS login (needs bot token, Google OAuth client and SMS provider).
   - ⬜ Listening/Speaking/Writing parts of the placement test (needs licensed audio + AI scoring, Stage 3+).
3. ⬜ A1–C1 lessons (Solutions ↔ Murphy unit mapping, 70% unlock rule)
4. ⬜ Books (only after the licence is confirmed)
5. ⬜ Gamification · 6. ⬜ Payments · 7. ⬜ Admin / mentor / centre panels · 8. ⬜ Telegram bot

## Phase 1 — Foundation ✅
- ✅ pnpm monorepo (`apps/api`, `apps/web`, `packages/shared`, `packages/database`)
- ✅ Full PostgreSQL schema (≈60 tables), init migration with CHECK constraints, seed (reference + labelled demo data)
- ✅ NestJS API: register/login/refresh/logout/me, rotation + reuse detection, lockout, rate limits, RBAC, audit log, OpenAPI
- ✅ Dashboard API computed from real records (streak, goal, XP, weekly chart, skills, continue learning, recommendations, vocabulary preview, upcoming exams)
- ✅ Web: design system, light/dark/system theme, UZ/RU/EN i18n, landing, login, register, protected routes with silent refresh, responsive sidebar/drawer, student dashboard, settings (persisted to profile)
- ✅ Tests: shared unit (6), API unit (1) + e2e (10), browser flow (21 checks)
- ⬜ Email verification / password reset (needs email provider decision)

## Phase 2 — Curriculum & core learning
Learning path & course/unit/lesson pages, lesson player (content blocks), Books library (licence-aware), Grammar Academy (UZ/RU/EN explanations), Vocabulary center (flashcards + SRS from `@ea/shared/srs`, daily 50), study-session tracking → `daily_activity`, XP ledger rules, placement test v1. Admin CMS for these entities.

## Phase 3 — Skills & exercise engine
Exercise engine for all `ExerciseType`s with auto-checking + explanations, Reading, Listening (player, speed, licence-gated transcripts), Speaking (recording), Writing (editor + submissions).

## Phase 4 — AI Teacher
Orchestrator + 8 agents, chat + voice (STT/TTS/Realtime), writing & speaking feedback with teacher review, learner memory, usage limits per plan.

## Phase 5 — Exams
Timed exam engine with randomization, CEFR assessments, IELTS (L/R/W/S + full mocks, band *estimates*), Cambridge A2–C1 practice.

## Phase 6 — Management
Admin panel (all modules from the brief), Teacher panel (classes, assignments, reviews, attendance, reports), analytics, gamification (missions, leaderboards, certificates), subscriptions & payments (Click/Payme/Stripe).

## Phase 7 — Mobile & launch
Expo app reusing `@ea/shared`, Playwright suite in CI, security review, performance, Docker images, deploy (Vercel + backend host + managed Postgres/Redis + object storage).
