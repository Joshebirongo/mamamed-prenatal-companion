# MamaMed Backend API Audit (Phase 2)

Date: 2026-12-26 (audited on branch `qa/backend-api-audit-phase-2`, based on up-to-date `main` after the Phase 1 CI merge)
Scope: Node.js (ESM) / Express 5 / Sequelize 6 / PostgreSQL / JWT / `node:test`. No frontend. **No API behaviour changes in this phase.**

## Method
- Static code audit of routes, controllers, middlewares, services, models, schema, scripts, and tests.
- Reproduced all 8 listed bugs with real HTTP requests against `app.js` + `supertest` on a throwaway PostgreSQL test database (`mamamed_test`, credentials only in the local shell/CI env).
- Before this phase: `npm test` = 22 unit tests (mocked DB), no HTTP/integration tests, no PostgreSQL-backed tests.
- After this phase: 41 tests total = 33 pass + 8 `todo` bug-regression specs + 0 fail; coverage report below.

## Route inventory

| Method | Path | Auth | Roles | Validation (actual) | Main status codes (actual) | Existing test coverage | Notes / problems |
|---|---|---|---|---|---|---|---|
| GET | `/health` | None | Public | None | 200 | None | No DB check (`src/app.js:13-18`). |
| GET | `/api/` | None | Public | None | 200 | None | Welcome only (`src/routes/index.js:10`, `src/controllers/apiController.js:2-6`). |
| POST | `/api/auth/login` | None | Public | Requires `email`+`password` truthy; email lowercased/trimmed as string | 200, 400, 401, 403, 423, 500 | None before Phase 2; integration added | **BUG 3:** numeric email -> 500 `email.trim is not a function` (`src/services/authService.js:24`). No request rate limiting. |
| POST | `/api/auth/change-password` | JWT | Any authenticated user | Requires current/new password; new >= 8; new != current | 200, 400, 401, 403, 404, 500 | None before Phase 2; integration added | `mustChangePassword` is put in the token but never enforced (`src/services/authService.js:103,198`, `src/middlewares/authMiddleware.js:4-28`). |
| POST | `/api/mothers` | JWT + role | `HEALTH_WORKER` | Name <=150, phone format/7-15 digits, explicit consent, channel SMS/WHATSAPP, EDD within next 42 weeks or birth date within last 24 months | 201, 400, 401, 403, 500 | Unit: `registerMother` happy/validation/transactions (`tests/motherService.test.js`), date boundaries (`tests/dateBoundaries.test.js`), integration | Clinic/staff IDs come from JWT. Phone validation permissive on separators. |
| GET | `/api/mothers` | JWT + role | `HEALTH_WORKER`, `CLINIC_MANAGER` | Clinic from JWT | 200, 401, 403, 500 | Integration added | Clinic-scoped query OK (`src/services/motherService.js:273-281`). No pagination. |
| GET | `/api/mothers/:id` | JWT + role + clinic guard | `HEALTH_WORKER`, `CLINIC_MANAGER` | `:id` used as DB PK; clinic checked via `authorizeClinic` | 200, 401, 403, 404, 500 | Unit: clinic access; integration added | **BUG 1:** invalid id (`abc`) -> 500 HTML stack trace (`src/routes/motherRoutes.js:39`, `src/middlewares/authMiddleware.js:52-90`, `src/services/motherService.js:283-297`). |
| PUT | `/api/mothers/:id` | JWT + role + clinic guard | `HEALTH_WORKER` | Only `full_name`, `phone`, `expected_due_date`; due date validated | 200, 400, 401, 403, 404, 500 | Integration added | **BUG 6:** archived (consent withdrawn) mother can still be edited (`src/services/motherService.js:299-384` has no status/consent check). |
| POST | `/api/mothers/:id/consent/withdraw` | JWT + role + clinic guard | `HEALTH_WORKER` | Requires active consent record | 200, 401, 403, 404, 409, 500 | Integration added | Cancels scheduled reminders and archives mother in one transaction with audit (`src/services/motherService.js:399-491`). |
| POST | `/api/mothers/:id/children` | JWT + role + clinic guard | `HEALTH_WORKER` | `birth_date` format/past-or-today check only | 201, 400, 401, 403, 404, 500 | Integration added | **BUG 7:** accepts `2001-01-01`, missing 24-month bound enforced by registration (`src/services/calendarService.js:323-345` vs `src/services/motherService.js:72-97`). |
| GET | `/api/visits/mother/:motherId` | JWT + role | `HEALTH_WORKER`, `CLINIC_MANAGER` | Clinic-scoped mother lookup | 200, 401, 403, 404, 500 | Integration added | Cross-clinic returns 404 (safe isolation). No pagination. |
| GET | `/api/visits/:id` | JWT + role + clinic guard | `HEALTH_WORKER`, `CLINIC_MANAGER` | Clinic resolved via visit->mother | 200, 401, 403, 404, 500 | Integration added | Invalid id may hit same unhandled-cast path as BUG 1. |
| PATCH | `/api/visits/:id/status` | JWT + role + clinic guard | `HEALTH_WORKER` | Status `attended/absent/closed`; upcoming attended/absent blocked | 200, 400, 401, 403, 404, 409, 500 | Unit: status/reminder cancellation; integration added | Cancels scheduled reminders on terminal status. |
| POST | `/api/visits/:id/postpone` | JWT + role + clinic guard | `HEALTH_WORKER` | `new_date` regex + `new Date(...).getTime()` + strictly future | 200, 400, 401, 403, 404, 409, 500 | Integration added | **BUG 4** invalid calendar date -> 500 DB error (`src/services/calendarService.js:572-586`); **BUG 8** second postpone overwrites `original_date` (`src/services/calendarService.js:597`); **BUG 6** archived mother's visits can be postponed. |
| POST | `/api/visits/reminders/process` | JWT + role | `HEALTH_WORKER` | Clinic from JWT; consent + active mother checked | 200, 400, 401, 403, 500 | Unit: reminder processing; integration added | Simulated delivery only; records audit entries. |
| GET | `/api/visits/follow-ups` | JWT + role | `HEALTH_WORKER`, `CLINIC_MANAGER` | Clinic + active consent checked | 200, 400, 401, 403, 500 | Unit + integration added | No pagination; creates missing follow-up cases during a GET (side effect). |
| POST | `/api/visits/follow-ups/:id/attempts` | JWT + role | `HEALTH_WORKER` | Outcome and level allowlists, note <= 2000, active consent | 201, 400, 401, 403, 404, 409, 500 | Unit + integration added | Good clinic/consent/status checks (`src/services/followUpService.js:119-214`). |

## Reproduced problems (confirmed by real HTTP against `app.js` + PostgreSQL)

1. **`GET /api/mothers/abc` returns an HTML stack trace with internal paths.**
   - Valid JWT: `500`, `content-type: text/html; charset=utf-8`, body starts `<!DOCTYPE html><html lang="en">...` with Express error page. (With an invalid JWT, `authenticate` returns `401` JSON before this path.)
   - Cause: no param validation; Sequelize invalid PK cast error falls through to Express default HTML error handler; no central JSON error handler in `src/app.js`.

2. **Malformed JSON returns an HTML stack trace.**
   - `POST /api/auth/login` with raw `{bad` and `Content-Type: application/json` -> `400`, `text/html; charset=utf-8`, HTML body containing `SyntaxError: Expected property name or '}' in JSON at position 1` and stack frames.
   - Cause: `express.json()` (`src/app.js:7`) with no error-handling middleware.

3. **Login with a numeric email returns 500 `email.trim is not a function`.**
   - `POST /api/auth/login` body `{"email":123,"password":"x"}` -> `500`, JSON `{"status":"error","message":"email.trim is not a function"}`.
   - Cause: `src/services/authService.js:24`.

4. **Postponing a visit to `2027-02-31` returns 500 with a database error.**
   - `POST /api/visits/:id/postpone` body `{"new_date":"2027-02-31"}` -> `500`, `{"status":"error","message":"invalid input syntax for type date: \"Invalid date\""}` (with Sequelize moment deprecation warning).
   - Cause: JS date overflow check only (`src/services/calendarService.js:572-579`); invalid calendar date passed to Sequelize/PostgreSQL.

5. **A deactivated user's existing token still reads mother records (tokens last 8 hours).**
   - Get token via login, set `users.is_active = false`, call `GET /api/mothers` with same token -> `200` returning rows.
   - Cause: `authenticate` verifies signature/expiry only (`src/middlewares/authMiddleware.js:4-28`); no active-user check; `jwt.sign(..., { expiresIn: '8h' })` (`src/services/authService.js:98-107`).

6. **An archived mother (consent withdrawn) can still be edited, and her visits postponed.**
   - `POST /api/mothers/:id/consent/withdraw` -> `200`, then `PUT /api/mothers/:id` -> `200`, then `POST /api/visits/:id/postpone` -> `200`.
   - Cause: `updateMother` (`src/services/motherService.js:337-384`) and `postponeClinicVisit` / `findVisit` (`src/services/calendarService.js:430-457,564-623`) do not require `status = 'ACTIVE'` or active consent.

7. **`POST /api/mothers/:id/children` accepts a birth date of `2001-01-01`, although registration limits it to 24 months.**
   - Active mother, `{"birth_date":"2001-01-01"}` -> `201` and creates child + generated visits.
   - Cause: `recordChildBirth` only checks valid/past/today (`src/services/calendarService.js:323-345`), missing 24-month bound from `validateBirthDate` (`src/services/motherService.js:72-97`). (On an archived mother this route returns 404 because `recordChildBirth` does filter `status: 'ACTIVE'`.)

8. **Postponing twice overwrites `original_date`, losing the first scheduled date.**
   - Original `2027-01-13` -> postpone `2027-06-01`: `original_date = 2027-01-13` -> postpone `2027-07-01`: `original_date = 2027-06-01` (first date lost).
   - Cause: `src/services/calendarService.js:597` unconditionally sets `original_date: visit.scheduled_date`.

## Other findings (investigated)

### Critical
- **No central JSON error handler / stack trace and internal path leakage.** `src/app.js` has no 404 or error middleware. Express default returns HTML with stack traces (bugs #1, #2). Async handlers catch errors ad hoc; any escape produces HTML 500.

### High
- **JWT not invalidated on deactivation / lock state (High).** `src/middlewares/authMiddleware.js:4-28`, `src/services/authService.js:98-107`. Deactivated users keep access until 8h expiry.
- **`mustChangePassword` never enforced.** Put in token at `src/services/authService.js:103` (and cleared at `:198`), never checked in `authenticate`/routes/middlewares.
- **No login rate limiting / IP throttling.** Per-account lockout (`MAX_LOGIN_ATTEMPTS = 5`, `LOCK_DURATION = 15 min`) exists in `src/services/authService.js:7-8,60-79`, but no IP/network rate limit or security audit of failed attempts.
- **No security headers.** No `helmet` / CSP / HSTS / `X-Content-Type-Options` in `src/app.js`.
- **Archived-record state not consistently enforced.** Withdrawal archives and cancels reminders, but edit/postpone/child-birth/follow-up paths are inconsistent (bugs #6, #7).

### Medium
- **`/health` does not check DB.** Always 200 (`src/app.js:13-18`).
- **No graceful shutdown / DB close on SIGTERM/SIGINT.** `src/server.js` only starts listening.
- **No required environment variable validation at startup.** Missing DB/JWT env fails late (`src/config/database.js`, `src/services/authService.js:91-93`).
- **No logging / request logging / auth-failure audit.** Only console logs in scripts/server; audit logs are written for domain actions (mother, visit, consent, reminders, follow-ups), not authentication failures.
- **Unbounded list queries (no pagination).** `GET /api/mothers` (`src/services/motherService.js:273`), `GET /api/visits/mother/:motherId` (`src/services/calendarService.js:460`), `GET /api/visits/follow-ups` (`src/services/followUpService.js:39`).
- **Schema/migration/model drift.** Schema uses SQL constraints and a partial unique index (`uq_reminders_visit_offset_scheduled` from `src/scripts/migrateReminderHistory.js`), while Sequelize models do not declare that index; `visits.original_date` is stored but no DB rule preserves the first scheduled date; setup relies on one-off JS scripts rather than a versioned migration table.
- **No request body size limit configured explicitly** (Express default 100kb).

### Low
- **CORS not configured** (API-only repo today; needs decision if a frontend is added).
- **Sensitive/unused untracked workspace files** (`.test-token`, `test-auth.js`, `src/services/motherService.local-backup.js`) were merged into `main` with Phase 1; should be reviewed/removed or confirmed secret-free before deployment.

**Findings checked and found NOT to be problems (or accurately scoped):**
- Role/clinic isolation on `GET /api/mothers/:id`, `PUT`, `POST /withdraw`, `POST /children`, `GET /api/visits/:id`, `PATCH /status`, `POST /postpone` works via `authorizeClinic`/service clinic filters (integration tests pass). `SYSTEM_ADMIN` is blocked from all clinic-scoped routes.
- Consent checks in reminder processing, follow-up listing, and follow-up attempt recording work as documented (integration tests pass).
- Registration transactional rollback works (integration test injects a calendar failure and asserts zero mother/consent/audit rows persist).

## Coverage before / after Phase 2

Measured with `node --test --experimental-test-coverage "tests/**/*.test.js"` on the same local PostgreSQL test DB:

| Metric | Before Phase 2 (Phase 1 baseline) | After Phase 2 |
|---|---|---|
| Tests | 22 pass, 0 fail | 33 pass, 8 todo, 0 fail (41 total) |
| All-files line % | 72.94% | 84.74% |
| All-files branch % | 69.03% | 75.89% |
| All-files function % | 64.71% | 82.42% |
| `authMiddleware.js` lines | 34.07% | 70.33% |
| `calendarService.js` lines | 48.56% | 70.83% |
| `motherService.js` lines | 51.91% | 72.84% |

No coverage threshold configured in CI (as requested in Phase 1).

## Phase 3 candidates (do not implement before approval)
- Add central JSON error handler (400 for malformed JSON / invalid params, hide stack traces); add 404 handler.
- Validate route params and email/password/date types.
- Enforce active-user check on authenticated requests (and decide token revocation strategy); enforce `mustChangePassword`.
- Add login rate limiting and security headers.
- Fix archived-record guards (business rule decision required).
- Fix child birth date 24-month rule, invalid calendar date rejection, and `original_date` preservation.
- Add env validation, DB-aware `/health`, graceful shutdown, versioned migrations/bootstrap scripts, deployment docs.

## Open questions for approval (Phase 3)
- What actions are allowed on an archived / consent-withdrawn mother record? (Recommended: block edits, postpone, child-birth registration; allow read/audit only.)
- Should deactivated users be blocked immediately on the next request (DB lookup per request) or only at token expiry?
- Should `mustChangePassword` block all endpoints except `/api/auth/change-password` and `/api/auth/login`?
