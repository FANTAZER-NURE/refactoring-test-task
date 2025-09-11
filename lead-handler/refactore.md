# Refactoring Plan for Lead Handler

This document outlines concrete, incremental refactors to improve structure, reliability, security, and maintainability of the project. It is ordered to deliver quick wins first, followed by modularization and deeper architectural improvements.

## Summary of Key Issues
- Monolithic `AppService` (1000+ LOC) mixes concerns: persistence, validations, 3rd‑party integrations (Facebook/Alter/Elnopy/Robotnik), Telegram, hashing, and error handling.
- Manual SHA‑256 implementation in `AppService` instead of Node’s `crypto`.
- Configuration via `process.env` scattered across services; no schema validation.
- Logging severity casing mismatch: backend stores lowercase (`debug`, `info`…), frontend UI expects uppercase (`DEBUG`, `INFO`…).
- Prisma schema smells:
  - `Lead` model has both `fullPhone` and `fullphone` fields (duplication).
  - `Logs.severity` is `String?`, not an enum; missing useful indexes.
  - `Logs` has unusual relations (`Lead[]`) and commented relation to `Lead` by `leadId`.
- HTTP/axios usage is ad‑hoc; duplicated error handling; inconsistent timeouts and headers; stray `console.log`.
- Runtime toggle (`toggle-destination`) is in‑memory only; resets on restart; endpoint isn’t namespaced/secured.
- Security/UX:
  - Frontend dashboard uses `NEXT_PUBLIC_PASSWORD` and stores it in `localStorage`.
  - Telegram webhook unauthenticated; no signature/secret validation.
- DevOps:
  - `compose.dev.yaml` env names don’t match app (`PORT` vs `LEAD_HANDLER_APP_PORT`); frontend uses `REACT_APP_API_URL` but code reads `NEXT_PUBLIC_LOGS_URL`.
- Minor bugs:
  - `handleAxiosError`: logs `error.response` under the `error.request` branch.
  - `sendDataToRobotnikTogler` name + octal `0o7` leadId.
  - Default token literal embedded in code.

## Quick Wins (1–2 hours)
- Replace custom SHA‑256 with Node `crypto`.
- Fix `handleAxiosError` branch to log `error.request` properly.
- Remove `console.log` in `sendToRobotnik`.
- Normalize log severity casing end‑to‑end or adapt UI to be case‑insensitive.
- Rename `sendDataToRobotnikTogler` to `logRobotnikToggle` or remove if unused.
- Add global validation pipe with sane defaults.
- Provide `.env.example` and consolidate `PORT` usage.

## Prioritized Refactor Plan
1) Configuration and Validation
- Add `@nestjs/config` `ConfigModule.forRoot({ isGlobal: true, validationSchema: Joi.object({...}) })`.
- Inject `ConfigService` into services instead of reading `process.env` directly.
- Centralize constants (API base URLs, timeouts, retry counts) in a config provider.

2) HTTP Client & Error Handling
- Add `HttpModule.registerAsync` to provide a shared Axios instance with defaults: base headers, timeouts, `maxContentLength`, and interceptors for logging/metrics.
- Extract common axios error handling into a helper or interceptor; remove per‑method duplicates.

3) Logging Consistency
- Define a Prisma enum `LogSeverity` and use it in the schema; or standardize on lowercase and update the frontend to render case‑insensitively.
- Add indexes for `Logs(timestamp)`, `Logs(leadId)`, `Logs(severity)`, `Logs(context)`.
- Ensure `Logs` has a proper relation to `Lead` and remove the odd `Lead[]` field.

4) Domain Modularity
- Break `AppService` into modules/services:
  - `LeadsModule` (`LeadsService`): lead creation + orchestration.
  - `IntegrationsModule`: `FacebookService`, `AlterService`, `ElnopyService`, `RobotnikService`.
  - `NotificationsModule`: `TelegramService`, `SmsService` (if needed).
  - `CryptoUtil` or `HashingService` (using Node `crypto`).
- `AppController` delegates to `LeadsService` and a small `AdminController` for toggle/admin endpoints.

5) Endpoint Design & Security
- Namespace endpoints: `/api/leads` (POST), `/api/admin/destination` (GET/PATCH), `/api/logs`.
- Persist destination toggle in DB (simple key‑value table) to survive restarts.
- Add authentication for admin endpoints and logs dashboard (e.g., JWT with a single admin user or Basic Auth behind proxy).
- Telegram webhook: validate secret path (`/telegram/webhook/<token>`) or a header shared secret.

6) DTOs and Validation
- Split `CreateLeadDto` into smaller, purpose‑specific DTOs if different integrations require different fields.
- Add stricter validation: required fields, normalized phone/email, whitelisting, and `transform: true`.

7) Frontend Dashboard
- Remove `NEXT_PUBLIC_PASSWORD`; authenticate against backend (JWT or Basic Auth) and store a token in `httpOnly` cookie.
- Align to backend severity casing (render case‑insensitive or map).
- Add filter controls wired to existing query params: severity, context, leadId, dates, search.
- Improve pagination UX and empty state.

8) Testing
- Unit tests for each new service with mocks (`@nestjs/testing`).
- E2E covering `/registration`, integrations happy path (mock HTTP), and error cases.
- Contract tests for Facebook payload hashing and event formatting.

9) Observability & Hardening
- Replace ad‑hoc logging with `nestjs-pino` (structured logs), include request IDs and latency via interceptor.
- Add rate limiting/Throttler and Helmet.
- Timeouts and retries made configurable; circuit breakers for flaky integrations (e.g., `opossum`).

10) DevOps / Docker / Compose
- Pin Node and Postgres images to specific versions.
- Align envs: backend listens on `PORT`; compose maps host→container ports accordingly.
- Frontend env: use `NEXT_PUBLIC_LOGS_URL` (already used by code) and remove unused `REACT_APP_API_URL`.
- Add proper multi‑stage Dockerfiles for backend/frontend if deploying containers.

## Concrete Changes (by area)

### Backend (NestJS)
- `main.ts`
  - Add global pipes: `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))`.
- `AppModule`
  - Import `ConfigModule` and `HttpModule`.
- `src/app.service.ts`
  - Remove custom `sha256` and replace with `crypto.createHash('sha256').update(value).digest('hex')` called via a `HashingService`.
  - Delete stray `console.log`, rename or remove `sendDataToRobotnikTogler`.
  - Replace default embedded token literal with config.
  - Move Facebook/Elnopy/Alter/Robotnik/Telegram responsibilities to dedicated services; keep orchestration only.
- Error handling
  - Fix `handleAxiosError` to reference `error.request` in its branch and include `isAxiosError` guards.

### Database (Prisma)
- Schema cleanup:
  - Remove duplicate `Lead.fullphone` (keep `fullPhone`).
  - Convert `Logs.severity` to Prisma enum `LogSeverity` (`DEBUG|INFO|WARNING|ERROR|CRITICAL`) or standardize on lowercase everywhere.
  - Add proper `Logs`→`Lead` relation: `lead Lead @relation(fields: [leadId], references: [id])` and remove `Lead[]` from `Logs`.
  - Indexes: `@@index([timestamp])`, `@@index([leadId])`, `@@index([severity])`, `@@index([context])`.
- Add a `Setting` table (`key` PK, `value` string/JSON) for runtime toggles like destination.

### Frontend (Next.js)
- Auth: Replace password in `localStorage` with backend auth. On login, call `/api/admin/login`, store token in httpOnly cookie, use it when querying `/api/logs`.
- Config: Ensure only `NEXT_PUBLIC_LOGS_URL` is used; remove `REACT_APP_*` remnants.
- Severity rendering: map to display colors case‑insensitively; or expect the new enum values.
- Filters UI: add inputs for severity, context, leadId, date range, and search.

### Security
- Add request size limits.
- Validate Telegram webhook secret.
- Rate‑limit `/registration` and admin endpoints.
- Use HTTPS in production; avoid exposing internal service URLs.

## Migration Notes
- Create Prisma migration for schema changes (enum + indexes + field removal + relations + `Setting`).
- Backfill `Logs.severity` to the chosen enum casing.
- If removing `fullphone`, write a data migration to move data to `fullPhone` (or vice‑versa), then drop the obsolete field.

## Suggested Implementation Sequence
1. ConfigModule + ValidationPipe + HttpModule shared client.
2. Fix small bugs (sha256, error handling, console.log) and unify severity mapping in UI temporarily.
3. Extract `FacebookService` and `TelegramService`; wire `AppService` to use them.
4. Prisma schema migration: severity enum, indexes, `Lead.fullphone` removal, `Logs` relation cleanup.
5. Frontend auth change and filters UI.
6. Extract remaining integrations (`AlterService`, `ElnopyService`, `RobotnikService`).
7. Add `SettingsService` to persist destination toggle; secure admin endpoints.
8. Tests (unit + e2e) and pino logging.

## Risks & Mitigations
- Schema changes may break existing queries: ship DB migrations with backups; test in staging.
- Changing auth for the dashboard requires coordination: release behind a feature flag and keep old path temporarily.
- Extracting services might introduce regressions: add unit tests around existing flows first.

## .env.example (proposed)
```
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://user:password@localhost:5432/lead_handler

TELEGRAM_BOT_TOKEN=
ROBOTNIK_URL=
SMSCLUB_API_KEY=

VLASYNK_TOKEN=
LEGKOKBBB_TOKEN=
TAIPAN_TOKEN=
ONION_TOKEN=
LONDON_TOKEN=
POOL_TOKEN=

NEXT_PUBLIC_LOGS_URL=http://localhost:4000
```

## Out-of-Scope Observations
- Consider an outbox/queue for external integrations to improve resilience and not block `/registration` on third‑party timeouts.
- Add metrics (Prometheus) for success/error rates and latencies per integration.

