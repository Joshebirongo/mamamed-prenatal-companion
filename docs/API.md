# MamaMed API Reference

Default local base URL: `http://localhost:3000` (configurable with `API_PORT` in `.env`; `PORT` is also accepted as a fallback). JSON is used for request and response bodies. Protected routes require `Authorization: Bearer <JWT>`.

## Authentication and roles
Tokens expire after eight hours. Each authenticated request checks the current database user: inactive and locked accounts are rejected immediately. If `must_change_password` is true, only `POST /api/auth/change-password` is allowed.

| Role | Permissions |
|---|---|
| HEALTH_WORKER | Create/update clinic records, manage consent and visits, process reminder simulations, record follow-up attempts. |
| CLINIC_MANAGER | Read records, follow-ups, reminder history and clinic audit history; create/deactivate health-worker accounts in their own clinic. |
| SYSTEM_ADMIN | Manage clinics, clinic-manager/NGO accounts, calendar rules and system settings; read privacy-safe platform audit history. No patient-record access. |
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
- `DELETE /api/mothers/:id` — HEALTH_WORKER; permanently deletes the mother record and associated children, consents, visits, reminders, follow-up cases and attempts on request. A minimal deletion audit event is retained without the mother's identifier or health details.
- `POST /api/mothers/:id/children` — HEALTH_WORKER; body `{"birth_date":"2026-12-20"}`. Must be a real date, not future, and within 24 months. Success 201; invalid date 400.

## Visits
Visit status values are stored and returned in uppercase: `PLANNED`, `ATTENDED`, `ABSENT`, `POSTPONED`, and `CLOSED`. The status update endpoint accepts the documented lowercase request values and normalizes them before persistence. The model and PostgreSQL constraint enforce the same allowed set.

- `GET /api/visits/mother/:motherId` — HEALTH_WORKER or CLINIC_MANAGER; clinic-scoped visit calendar (200).
- `GET /api/visits/:id` — HEALTH_WORKER or CLINIC_MANAGER; visit detail (200; invalid ID 400; cross-clinic 403; missing 404).
- `PATCH /api/visits/:id/status` — HEALTH_WORKER; body `{"status":"attended"}`; values: attended, absent, closed. Upcoming visits cannot be marked attended/absent.
- `POST /api/visits/:id/postpone` — HEALTH_WORKER; body `{"new_date":"2027-03-15"}`; must be a real future date. Repeated postponements preserve the first date in `original_date`; archived mothers' visits cannot be postponed.
- `GET /api/visits/reminders` — HEALTH_WORKER or CLINIC_MANAGER; read-only reminder delivery history for the user's clinic.
- `POST /api/visits/reminders/process` — HEALTH_WORKER; no body; processes due reminders for the user's clinic after consent checks. Delivery is simulated only.
- `GET /api/visits/status-to-confirm` — HEALTH_WORKER or CLINIC_MANAGER; overdue planned/postponed visits that still need an attendance status; these are not treated as missed visits.
- `GET /api/visits/audit-logs` — CLINIC_MANAGER; read-only activity history for users assigned to the manager's clinic; excludes field values and patient health data.
- `GET /api/visits/follow-ups/not-reached` — CLINIC_MANAGER; review cases that reached the configured unsuccessful-attempt limit.
- `GET /api/visits/follow-ups` — HEALTH_WORKER or CLINIC_MANAGER; overdue visit follow-ups for the user's clinic.
- `POST /api/visits/follow-ups/:id/attempts` — HEALTH_WORKER. Body:
  ```json
  {"outcome":"CONTACTED","level":"PHONE_CALL","note":"Synthetic test note"}
  ```
  Outcomes: CONTACTED, NO_ANSWER, WRONG_NUMBER, RESCHEDULED, REFERRED, DECLINED, RESOLVED. `RESCHEDULED` requires a future `new_date`; repeated `NO_ANSWER` attempts close the daily case as `NOT_REACHED` after the configured limit, while `WRONG_NUMBER` remains open for phone correction. Levels: PHONE_CALL, SMS, WHATSAPP, IN_PERSON. Note max 2,000 characters.


## Platform administration and clinic staff endpoints

All endpoints below require a JWT.

- `GET /api/admin/clinics` — SYSTEM_ADMIN; list clinics.
- `POST /api/admin/clinics` — SYSTEM_ADMIN; body `{"name":"Clinic name","city":"Goma"}`.
- `PATCH /api/admin/clinics/:id` — SYSTEM_ADMIN; body `{"is_active":false}`. Deactivation also disables accounts assigned to that clinic.
- `GET /api/admin/users` — SYSTEM_ADMIN; list manager and NGO accounts without password hashes.
- `POST /api/admin/users` — SYSTEM_ADMIN; body `{"email":"manager@example.test","role":"CLINIC_MANAGER","clinic_id":1}` or role `NGO_OFFICER` without a clinic. The response contains a one-time temporary password; the account must change it at first login.
- `PATCH /api/admin/users/:id` — SYSTEM_ADMIN; activate/deactivate an account.
- `GET /api/admin/calendar-rules`, `POST /api/admin/calendar-rules`, `PATCH /api/admin/calendar-rules/:id` — SYSTEM_ADMIN; manage ANTENATAL/EDD and POSTNATAL or IMMUNIZATION/DOB rules.
- `GET /api/admin/settings`, `PATCH /api/admin/settings` — SYSTEM_ADMIN; supported keys: `REMINDER_SEND_HOUR`, `FOLLOW_UP_MAX_ATTEMPTS`, `REMINDER_RETRY_LIMIT`, `FOLLOW_UP_GENERATION_HOUR`. Follow-up cases are generated automatically at this UTC hour and once on API startup; the job is idempotent.
- `GET /api/admin/audit-logs` — SYSTEM_ADMIN; platform audit metadata only. Old/new values and patient data are intentionally excluded.
- `GET /api/staff`, `POST /api/staff`, `PATCH /api/staff/:id` — CLINIC_MANAGER; manage only HEALTH_WORKER accounts belonging to the manager's own clinic. Creation returns a one-time temporary password.

Bootstrap the first administrator after applying the schema:
```bash
npm --prefix backend run seed:admin
```
Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) in the private root `.env` before running this command. The script seeds the role catalog and creates the first SYSTEM_ADMIN only when one does not already exist. The first administrator must change the supplied password at first login.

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
