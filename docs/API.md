# MamaMed API Reference

Default local base URL: `http://localhost:3000` (configurable with `API_PORT` in `.env`; `PORT` is also accepted as a fallback). JSON is used for request and response bodies. Protected routes require `Authorization: Bearer <JWT>`.

## Authentication and roles
Tokens expire after eight hours. Each authenticated request checks the current database user: inactive and locked accounts are rejected immediately. If `must_change_password` is true, only `POST /api/auth/change-password` is allowed.

| Role | Permissions |
|---|---|
| HEALTH_WORKER | Create/update clinic records, manage consent and visits, process reminder simulations, record follow-up attempts. |
| CLINIC_MANAGER | Read records and follow-ups for their own clinic. |
| SYSTEM_ADMIN | No clinic patient-record access through these endpoints. |

Clinic scope always comes from the authenticated account.

## Response format
Most successful resource responses use `{"status":"success","data":...}`; login and password-change responses also include their authentication fields at the top level. Errors use `{"status":"error","message":"..."}`. Malformed JSON and unknown routes return JSON 400 and 404. Internal stack traces and SQL errors are not exposed.

Example resource response:
```json
{"status":"success","data":[]}
```

Example error response:
```json
{"status":"error","message":"The id parameter must be a valid numeric identifier."}
```

Login returns `status`, `message`, and `data` containing the JWT and user summary. Password change returns `status`, `message`, `token`, and `user` at the top level. Never copy a real token into documentation or issue comments.

## Public and authentication endpoints
- `GET /health` — 200 API process health.
- `GET /api/` — 200 welcome response.
- `POST /api/auth/login` — body `{"email":"worker@example.test","password":"YourPassword"}`; returns 200 with JWT. Errors: 400 invalid/missing fields, 401 invalid credentials, 403 inactive account, 423 locked account.
- `POST /api/auth/change-password` — authenticated body `{"currentPassword":"CurrentPassword","newPassword":"NewPassword123!"}`; minimum eight characters and must differ. Returns 200 with replacement token; errors 400, 401, 403, 404.

## Mothers and consent
- `POST /api/mothers` — HEALTH_WORKER. Pregnancy body:
  ```json
  {"full_name":"Synthetic Mother","phone":"+243812345678","expected_due_date":"2027-06-01","consent_given":true,"consent_channel":"SMS"}
  ```
  For an existing child, send `birth_date` instead of `expected_due_date`. Explicit consent required. Success 201; validation 400.
- `GET /api/mothers` — HEALTH_WORKER or CLINIC_MANAGER; lists own clinic (200).
- `GET /api/mothers/:id` — HEALTH_WORKER or CLINIC_MANAGER; clinic-scoped record (200; malformed ID 400; cross-clinic 403; missing 404).
- `PUT /api/mothers/:id` — HEALTH_WORKER; body may include `full_name`, `phone`, `expected_due_date`. Archived records cannot be edited (409).
- `POST /api/mothers/:id/consent/withdraw` — HEALTH_WORKER; no body; withdraws consent, archives mother and cancels scheduled reminders (200; missing 404; no active consent 409).
- `POST /api/mothers/:id/children` — HEALTH_WORKER; body `{"birth_date":"2026-12-20"}`. Must be a real date, not future, and within 24 months. Success 201; invalid date 400.

## Visits
- `GET /api/visits/mother/:motherId` — HEALTH_WORKER or CLINIC_MANAGER; clinic-scoped visit calendar (200).
- `GET /api/visits/:id` — HEALTH_WORKER or CLINIC_MANAGER; visit detail (200; invalid ID 400; cross-clinic 403; missing 404).
- `PATCH /api/visits/:id/status` — HEALTH_WORKER; body `{"status":"attended"}`; values: attended, absent, closed. Upcoming visits cannot be marked attended/absent.
- `POST /api/visits/:id/postpone` — HEALTH_WORKER; body `{"new_date":"2027-03-15"}`; must be a real future date. Repeated postponements preserve the first date in `original_date`; archived mothers' visits cannot be postponed.
- `POST /api/visits/reminders/process` — HEALTH_WORKER; no body; processes due reminders for the user's clinic after consent checks. Delivery is simulated only.
- `GET /api/visits/follow-ups` — HEALTH_WORKER or CLINIC_MANAGER; overdue visit follow-ups for the user's clinic.
- `POST /api/visits/follow-ups/:id/attempts` — HEALTH_WORKER. Body:
  ```json
  {"outcome":"CONTACTED","level":"PHONE_CALL","note":"Synthetic test note"}
  ```
  Outcomes: CONTACTED, NO_ANSWER, RESCHEDULED, REFERRED, DECLINED, RESOLVED. Levels: PHONE_CALL, SMS, WHATSAPP, IN_PERSON. Note max 2,000 characters.

## Setup and tests
Copy the root `.env.example` to the root `.env`; the backend loads this file from its workspace. Configure DB_USER, DB_PASSWORD, DB_NAME, DB_HOST, DB_PORT, POSTGRES_ADMIN_PASSWORD and a private JWT_SECRET. With the supplied Compose file, the PostgreSQL service is named `postgres` and is exposed on host port 5433 by default. Never commit `.env` or publish secrets.

From Git Bash at the repository root, start PostgreSQL and apply the schema to the development database:
```bash
docker compose up -d
docker compose exec -T postgres psql -U postgres -d mamamed_db < docs/resources/schema/schema.sql
npm --prefix backend ci
npm --prefix backend run seed:calendar
npm --prefix backend run db:migrate-reminders
```
If your `.env` uses a different database name, replace `mamamed_db` in the command. Do not apply schema setup to a database containing real data.

For integration tests, create a separate test database and apply the schema to it:
```bash
docker compose exec postgres psql -U postgres -d mamamed_db -c "CREATE DATABASE mamamed_test;"
docker compose exec -T postgres psql -U postgres -d mamamed_test < docs/resources/schema/schema.sql
```
In Git Bash, set `export DB_NAME=mamamed_test` before running `npm --prefix backend run seed:calendar`, `npm --prefix backend run db:migrate-reminders`, and `npm --prefix backend test`. In PowerShell, use `$env:DB_NAME = "mamamed_test"`. Restore `DB_NAME=mamamed_db` before starting the development API. The test helper refuses to truncate any database whose name does not end in `_test`. Tests use synthetic data only.

## Known limitations
- Reminder delivery is simulated; no SMS/WhatsApp provider is connected.
- The API does not diagnose, triage emergencies or replace qualified care.
- Calendar rules need local clinical validation before real-world use.
- List endpoints do not yet provide pagination.
- `/health` reports process health, not database readiness.
- Browser requests are allowed only from the origin(s) configured in the root `.env` variable `FRONTEND_URL` (comma-separated when multiple origins are required). Configure the deployed frontend origin and restart the API before deployment.
- Use synthetic data only in development and tests.
