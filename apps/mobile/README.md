# Mobile app (Phase 7)

Will be an **Expo (React Native)** app in this folder, reusing `@ea/shared` (validators, types, SRS and streak logic) and the same REST API.
Auth: Bearer access token in memory + refresh token in `expo-secure-store`, calling the same `/api/v1/auth/*` endpoints as the web BFF.
Not scaffolded yet on purpose — the API contract is stabilised first (Phases 1–5).
