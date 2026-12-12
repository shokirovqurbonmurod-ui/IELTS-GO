# IELTS GO

> **From A1 to C1. One Platform. One Journey.**
> AI-powered English learning ecosystem: structured CEFR curriculum, book-linked lessons, AI teacher (UZ/RU/EN), IELTS · CEFR · Cambridge preparation, teacher & admin panels, web + mobile.

**Status:** Phase 1 (foundation) is complete and tested — see [docs/ROADMAP.md](docs/ROADMAP.md).

| | |
|---|---|
| ![Dashboard light](docs/screenshots/dashboard-light-uz.png) | ![Dashboard dark](docs/screenshots/dashboard-dark-uz.png) |

## Repository layout
```
english-academy/
├── apps/
│   ├── api/            NestJS 12 REST API (modular monolith)  → http://localhost:4000/api/v1
│   │   ├── src/auth  users  dashboard  audit  health  prisma  common  config
│   │   └── test/       end-to-end tests (real Postgres)
│   ├── web/            Next.js 16 + React 19 + Tailwind 4 + Motion → http://localhost:3000
│   │   └── src/
│   │       ├── app/(auth)      login, register (+ server actions)
│   │       ├── app/(student)   dashboard, settings, roadmap sections
│   │       ├── components/     ui (design system), shell (sidebar/topbar), dashboard, auth
│   │       ├── i18n/           en / uz / ru dictionaries
│   │       ├── lib/            api client (BFF), session, cookies
│   │       └── proxy.ts        route protection + silent token refresh
│   └── mobile/         Expo app (Phase 7)
├── packages/
│   ├── shared/         Zod validators, types, constants, RBAC map, streak + SRS logic (+ tests)
│   └── database/       Prisma schema, migrations, seed, generated client
├── docs/architecture/  system · database (ERD) · design system · authentication
├── docker-compose.yml  PostgreSQL 16 + Redis 7 for local development
└── .github/workflows/ci.yml
```

## Windows setup (step by step)

### 1. Install tools (once)
1. **Node.js 22 LTS** — https://nodejs.org (tick "Automatically install the necessary tools").
2. **Git for Windows** — https://git-scm.com/download/win
3. **Docker Desktop** — https://www.docker.com/products/docker-desktop (enable WSL 2 when asked, then restart).
4. **VS Code** (recommended) with extensions: *Prisma*, *Tailwind CSS IntelliSense*, *ESLint*.

Open **PowerShell** and enable pnpm (comes with Node via Corepack):
```bash
corepack enable
```
```bash
corepack prepare pnpm@10.28.0 --activate
```
Check: `node -v` → v22.x, `pnpm -v` → 10.x, `docker -v` works.

### 2. Get the code and install
```bash
git clone <your-repo-url> english-academy
```
```bash
cd english-academy
```
```bash
pnpm install
```

### 3. Environment files
```bash
copy .env.example .env
```
```bash
copy apps\web\.env.example apps\web\.env.local
```
Open `.env` and replace `JWT_ACCESS_SECRET` with the output of:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### 4. Start the database and prepare it
```bash
docker compose up -d
```
```bash
pnpm build:packages
```
```bash
pnpm db:deploy
```
```bash
pnpm db:seed
```

### 5. Run the app
Two terminals (or one with `pnpm dev`):
```bash
pnpm dev:api
```
```bash
pnpm dev:web
```
* Web: http://localhost:3000 — log in with **student@demo.ieltsgo.uz / Demo12345** (demo account, also `teacher@…` and `admin@…`).
* API docs (Swagger): http://localhost:4000/api/docs · health: http://localhost:4000/api/v1/health
* Database GUI: `pnpm db:studio`

### 6. Test
```bash
pnpm test
```
```bash
pnpm test:e2e
```
```bash
pnpm typecheck
```

### Common Windows problems
| Symptom | Fix |
|---|---|
| `P1001: Can't reach database server` | Docker Desktop not running → start it, then `docker compose up -d`. |
| Port 5432 already in use | Another PostgreSQL is installed. Stop it (Services → postgresql) or change the port in `docker-compose.yml` **and** `DATABASE_URL`. |
| `Invalid environment variables` on API start | `.env` missing at repo root, or `JWT_ACCESS_SECRET` shorter than 32 chars. |
| Web shows "Cannot reach the server" | API not running on :4000, or `apps/web/.env.local` missing. |
| `argon2` install error | Use Node 22 LTS x64; run `pnpm install` again. |
| Scripts blocked in PowerShell | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |

## Development rules
* Validation lives in `packages/shared` and is used by both web and API.
* Every API route is private unless decorated with `@Public()`; protect with `@RequirePermissions(...)`.
* Schema changes: edit `schema.prisma` → `pnpm db:migrate` (creates a migration) → commit the migration folder.
* Demo content must have `is_demo = true` and a `[DEMO]` label. Never seed demo data in production.
* Copyrighted publisher material (e.g. Oxford *Solutions*) is **not** stored unless a licence exists — books are `REFERENCE_ONLY` records; our lessons, explanations and exercises are original.
* Never put secrets in `NEXT_PUBLIC_*` variables or in client code.

## First super admin

There are no built-in admin passwords on a real deployment. Create the owner account yourself
(after `pnpm db:deploy` and `pnpm db:seed`), with credentials only you know:

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='YourStrongPass123' ADMIN_NAME='Your Name' pnpm admin:create
```

Running it again resets that account's password and keeps the SUPER_ADMIN role.

## Deploying the API on Railway

Railway service settings (set in the dashboard, Settings tab):
- Build command: `pnpm build:packages && pnpm --filter @ea/api build`
- Pre-deploy command: `pnpm db:deploy && pnpm db:seed` (migrations + reference data, no demo data)
- Start command: `node apps/api/dist/src/main.js`
- Health check path: `/api/v1/health`

1. Railway → **New Project → Deploy from GitHub repo** → `IELTS-GO`.
2. In the project: **+ New → Database → PostgreSQL**.
3. API service → **Variables**:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `JWT_ACCESS_SECRET` = a random string of 32+ characters
   - `NODE_ENV` = `production`
4. API service → **Settings → Networking → Generate Domain**.
5. Vercel → project → **Settings → Environment Variables**: `API_INTERNAL_URL` = the Railway domain
   (for example `https://ielts-go-api.up.railway.app`), then **Redeploy**.
6. Create your own admin: run `pnpm admin:create` with `DATABASE_URL` pointing at the Railway database
   (see "First super admin").
