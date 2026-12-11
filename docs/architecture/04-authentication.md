# 4. Authentication & authorization

## Tokens
| | Access token | Refresh token |
|---|---|---|
| Format | JWT HS256 (iss/aud checked) | 256-bit random, opaque |
| Lifetime | 15 min | 30 days |
| Stored (server) | nowhere (stateless) | SHA-256 hash in `refresh_tokens` |
| Stored (web) | `ea_at` httpOnly cookie | `ea_rt` httpOnly cookie |
| Stored (mobile) | memory | Expo SecureStore |

**Rotation with reuse detection:** every `/auth/refresh` revokes the old token and issues a new one in the same `family_id`. Presenting an already-revoked token revokes the whole family (stolen-token signal). The revoke is an atomic `UPDATE … WHERE revoked_at IS NULL`, so parallel refreshes can't both succeed.

## Passwords & login abuse
* argon2id hashing. Policy: 8–128 chars, ≥1 letter, ≥1 digit (shared Zod schema).
* 5 wrong passwords → account locked 15 min. Unknown emails still run a hash verify (equal timing, no user enumeration) and return the same generic error.
* Rate limits: register 5/min, login 10/min, refresh 30/min, global 120/min per IP.
* All auth events go to `audit_logs`.

## RBAC
Roles → permissions (`packages/shared/src/permissions.ts`, seeded to DB). The JWT carries permission keys; `@RequirePermissions(PERMISSIONS.LEARN)` guards routes. Every route is private by default (global guard); public routes opt out with `@Public()`.

| Role | Gets |
|---|---|
| STUDENT | learning.access, ai.use |
| TEACHER | + class/assignment management, feedback review, student progress |
| ADMIN | + content edit/publish, book licences, question bank, users, analytics, audit |
| SUPER_ADMIN | everything incl. roles, billing, settings |

## Endpoints
`POST /api/v1/auth/register` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` · `GET /auth/me` · `GET /users/me/profile` · `PATCH /users/me/preferences` · `GET /dashboard` · `GET /health`. Live docs: http://localhost:4000/api/docs

## Next steps (later phases)
Email verification & password reset (needs an email provider), Google sign-in, per-device session list, 2FA for admins.
