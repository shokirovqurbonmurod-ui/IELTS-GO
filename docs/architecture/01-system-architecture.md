# 1. System architecture

## Principles
| Decision | Choice | Why |
|---|---|---|
| Shape | **Modular monolith** (one NestJS app, one PostgreSQL) | One deploy, one DB transaction scope, fast iteration. Modules have clear boundaries so any one can be extracted into a service later. |
| Repo | **pnpm monorepo** | Web, mobile and API share validators/types (`@ea/shared`) — a rule changes in one place. |
| API style | REST + OpenAPI (`/api/docs`) | Web, mobile, teacher and admin clients all consume the same contract. |
| Web ↔ API | **BFF**: the Next.js server calls the API; the browser never sees tokens or the API host | Tokens live in `httpOnly` cookies → not readable by XSS. |
| Mobile ↔ API | Bearer tokens kept in Expo SecureStore | Same endpoints as web. |
| Validation | Zod schemas in `@ea/shared`, used by web forms **and** API pipes | No drift between client and server rules. |
| Content safety | `is_demo` flag + `[DEMO]` labels; `Book.license_status` | Demo data can never pass as real; licensed material is gated. |

## Diagram
```mermaid
flowchart LR
  subgraph Clients
    W[Web · Next.js 16<br/>student / teacher / admin]
    M[Mobile · Expo<br/>Phase 7]
  end
  subgraph API[NestJS API · modular monolith]
    AUTH[auth] --- USERS[users] --- DASH[dashboard]
    CUR[curriculum · P2] --- VOC[vocabulary/SRS · P2] --- EX[exercise engine · P3]
    AI[ai orchestrator · P4] --- EXAMS[exams/IELTS · P5] --- ADMIN[admin/teacher · P6]
  end
  W -- server-side fetch + cookies --> API
  M -- Bearer JWT --> API
  API --> PG[(PostgreSQL 16)]
  API --> R[(Redis · cache, queues, rate limits)]
  API --> S3[(Object storage · audio, images)]
  AI --> OAI[OpenAI · LLM, STT, TTS, Realtime]
```

## Request flow (web)
1. Browser requests `/dashboard`.
2. `apps/web/src/proxy.ts` checks cookies. No session → redirect `/login?next=…`. Access cookie expired but refresh cookie present → calls `POST /auth/refresh`, rotates tokens, sets fresh cookies.
3. The server component calls `apiFetch('/dashboard')` with `Authorization: Bearer <access>`.
4. API: `ThrottlerGuard` → `JwtAuthGuard` (global, everything private by default) → `PermissionsGuard` (`@RequirePermissions`) → controller → service → Prisma.

## Module map (API)
| Module | Phase | Owns tables |
|---|---|---|
| auth, users, audit | 1 ✅ | users, profiles, roles, permissions, refresh_tokens, audit_logs |
| dashboard | 1 ✅ | reads daily_activity, xp_events, skill_scores, lesson_progress… |
| curriculum, books | 2 | levels, courses, books, units, lessons, lesson_contents |
| grammar, vocabulary | 2 | grammar_topics, vocabulary_*, student_words |
| exercise engine, reading, listening, speaking, writing | 3 | exercises, questions, *_tasks, *_attempts |
| ai | 4 | ai_conversations, ai_messages, ai_usage, ai_feedback, learner_memories |
| exams | 5 | exams, exam_sections, exam_attempts, exam_answers, ielts_assessments |
| teaching, admin, gamification, billing | 6 | classes, assignments, achievements, plans, subscriptions, payments |

## AI architecture (planned, Phase 4)
`AI orchestrator` receives (student, agent, message) → loads the student context (level, weak skills, `learner_memories`, current lesson) → picks one of 8 agent prompts (Grammar, Vocabulary, Speaking, Writing, Reading, Listening, IELTS, General) → calls the model with structured output → moderates → stores messages + token usage → enforces per-plan daily limits (`ai_usage`). Writing/speaking scores are stored in `ai_feedback` with `review_status` so teachers can approve/adjust. All scores are labelled **estimates**.
