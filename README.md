# MamaMed Prenatal Companion

A maternal and child health follow-up web application for expecting mothers and new parents, paired with a clinic dashboard.

MamaMed is designed for an initial pilot with partner clinics in the Democratic Republic of the Congo (DRC). It helps health workers organize maternal and child follow-up from pregnancy through the child's first two years.

> **Project status:** Academic MVP under development. The repository is organized as a backend API, a frontend workspace, and project documentation. The backend MVP is implemented, and the React frontend now includes staff authentication, clinic workflows, English/French language switching, and dark/light themes. SMS and WhatsApp delivery is simulated; the application is not a medical diagnosis tool and does not replace care from qualified health professionals.

## The problem

Mothers may miss antenatal, postnatal, or immunization visits because dates are difficult to track and communication with health workers can be interrupted. Clinics may rely on paper registers and have difficulty identifying whom to contact after a missed visit.

MamaMed aims to make follow-up more consistent through a clinic-managed record, a visit calendar, discreet reminders, and tools for clinic staff.

## MVP scope

The current backend work includes:

- Staff authentication and role-based access.
- Clinic-scoped mother records.
- Explicit consent recording and consent withdrawal.
- Antenatal visit generation from the estimated due date (EDD).
- Postnatal and immunization visit generation from a child's date of birth.
- Visit retrieval, status management, and postponement.
- Reminder scheduling for two days and one day before a visit, subject to active consent.
- Simulated processing of due reminders, including delivery status and attempt history.
- Clinic-scoped identification of overdue visits and follow-up attempt tracking.
- Daily follow-up queues, including a separate status-to-confirm list, attempt limits, wrong-number handling, and not-reached manager review.
- Reminder delivery history with status/date filters; delivery remains simulated.
- Clinic manager creation/deactivation of health-worker accounts.
- System administrator management of clinics, manager/NGO accounts, calendar rules and system settings.
- Privacy-safe system-wide and clinic-scoped access/modification history.
- Permanent deletion of a mother's record and associated data on request, with minimal non-identifying audit metadata.

The MVP includes clinic and account administration, configurable calendar rules and operational settings, privacy-safe access history, clinic staff management, reminder logs, and follow-up workflows. The backend changes merged into `main` have passed the GitHub Actions backend test matrix (Node.js 22 and 24), dependency audit, and Docker Compose configuration/image-build validation. A local end-to-end run with the development Compose stack remains a final environment-level check. Version 2 features—educational content, aggregate reports, and the danger-sign checker—are intentionally outside the MVP.

## User roles

| Role | Main responsibilities |
|---|---|
| Health Worker / Midwife | Register and update mothers, manage consent, record visit outcomes, process reminders, and record follow-up attempts for their clinic. |
| Clinic Manager | View mother records belonging to their clinic; no mother-record editing. |
| System Administrator | Manage system-level configuration and clinic accounts; no access to mothers' personal records. |

Mothers are beneficiaries of the service and do not need an application login in this MVP.

## Technology stack

- **Runtime:** Node.js (ES modules)
- **API:** Express
- **Database:** PostgreSQL
- **ORM:** Sequelize
- **Authentication:** JSON Web Tokens (JWT)
- **Password hashing:** bcrypt
- **Local database environment:** Docker Compose
- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios
- **Automated tests:** Node.js built-in test runner

## Repository structure

```text
.
├── backend/
│   ├── src/
│   ├── tests/
│   ├── package.json
│   ├── package-lock.json
│   └── Dockerfile
├── frontend/             # React + Vite web application
├── docs/                 # Project, API, design and sprint documentation
├── .env.example          # Local environment template (kept at repository root)
├── docker-compose.yml    # Development stack: backend, frontend, PostgreSQL and pgAdmin
├── docker-compose.prod.yml # Production stack: backend and frontend (external PostgreSQL)
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or later
- npm
- Docker Desktop with Docker Compose
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Joshebirongo/mamamed-prenatal-companion.git
cd mamamed-prenatal-companion
git checkout main
```

Use `main` for the latest merged backend. Switch to the issue-specific branch (for example, `MPC-S06-6`) when working on that issue.

### 2. Install dependencies

```bash
npm --prefix backend ci
```

### 3. Configure environment variables

Copy the example file:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Update `.env` with your local PostgreSQL credentials and a private JWT secret. With the default Docker Compose configuration, `DB_USER` and `DB_PASSWORD` are used to initialize PostgreSQL and configure the backend. Compose overrides `DB_HOST` and `DB_PORT` inside the backend container so it connects to the `postgres` service.

Never commit the real `.env` file or share production secrets.

### 4. Start PostgreSQL

```bash
docker compose up -d
```

Wait until the PostgreSQL container is healthy. From Git Bash, apply the base schema to the default development database:

```bash
docker compose exec -T postgres psql -U postgres -d mamamed_db < docs/resources/schema/schema.sql
```

If your `.env` uses another database name, replace `mamamed_db` accordingly.

### 5. Prepare roles and the first system administrator

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) in the private root `.env`, then run the bootstrap command once after applying the schema:

```bash
npm --prefix backend run seed:admin
```

It creates the role catalog and the first system administrator only if one does not already exist. The administrator must change the password at first login. Do not commit or share these credentials.

### 6. Prepare calendar and reminder database features

Run the setup scripts in this order against the intended development database:

```bash
npm --prefix backend run seed:calendar
npm --prefix backend run db:migrate-reminders
```

Do not run database setup scripts against production data.

### 7. Start the API

Development mode:

```bash
npm --prefix backend run dev
```

Or standard mode:

```bash
npm --prefix backend start
```

The API reads the root `.env` file when run from the backend workspace and listens on port `3000` by default. Set `API_PORT` in `.env` to use another port (for example, `API_PORT=7599`). `PORT` is accepted as a fallback.

### 8. Check the API

- Health check: `GET http://localhost:3000/health`
- API welcome: `GET http://localhost:3000/api/`

## Frontend

The web client is in `frontend/`. Start it with `npm --prefix frontend install` and `npm --prefix frontend run dev`. Configure `VITE_API_URL` in `frontend/.env` (for example, `http://localhost:7599/api`) and set `FRONTEND_URL=http://localhost:5173` in the repository-root `.env` so the API accepts browser requests from the local client. The interface supports English/French and dark/light appearance. See [frontend setup and implemented features](frontend/README.md).

## Main API endpoints

All protected endpoints require a valid JWT in the `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Staff login |
| POST | `/api/auth/change-password` | Change the authenticated user's password |
| POST | `/api/mothers` | Register a mother with explicit consent |
| GET | `/api/mothers` | List mothers in the authenticated user's clinic |
| GET | `/api/mothers/:id` | Retrieve a clinic-scoped mother record |
| PUT | `/api/mothers/:id` | Update supported mother details |
| POST | `/api/mothers/:id/consent/withdraw` | Withdraw consent and archive the record |
| DELETE | `/api/mothers/:id` | Permanently delete a mother record on request |
| POST | `/api/mothers/:id/children` | Record a child's birth |
| GET | `/api/visits/mother/:motherId` | Retrieve a mother's visit calendar |
| GET | `/api/visits/:id` | Retrieve a visit |
| PATCH | `/api/visits/:id/status` | Record an eligible visit status |
| POST | `/api/visits/:id/postpone` | Postpone a visit to a future date |
| GET | `/api/visits/reminders` | View clinic reminder history |
| POST | `/api/visits/reminders/process` | Process due reminders for the authenticated clinic (health worker only; simulated delivery) |
| GET | `/api/visits/status-to-confirm` | List overdue visits awaiting attendance status |
| GET | `/api/visits/audit-logs` | View clinic audit history (clinic manager only) |
| GET/POST/PATCH | `/api/admin/clinics`, `/api/admin/users` | Manage clinics and platform accounts (system administrator only) |
| GET/POST/PATCH | `/api/admin/calendar-rules`, `/api/admin/settings` | Configure calendar rules and settings (system administrator only) |
| GET | `/api/admin/audit-logs` | View privacy-safe system audit history (system administrator only) |
| GET/POST/PATCH | `/api/staff` | Manage clinic health-worker accounts (clinic manager only) |
| GET | `/api/visits/follow-ups` | List overdue visits requiring clinic follow-up |
| POST | `/api/visits/follow-ups/:id/attempts` | Record a follow-up attempt (health worker only) |

### Follow-up attempt example

```json
{
  "outcome": "CONTACTED",
  "level": "PHONE_CALL",
  "note": "Mother was reached."
}
```

Allowed outcomes: `CONTACTED`, `NO_ANSWER`, `RESCHEDULED`, `REFERRED`, `DECLINED`, and `RESOLVED`.

Allowed contact levels: `PHONE_CALL`, `SMS`, `WHATSAPP`, and `IN_PERSON`.

Active consent is checked before reminder processing and before recording a contact attempt. Follow-up records and attempts are restricted to the authenticated user's clinic. Reminder processing records a simulated `sent` result; it does not contact an SMS or WhatsApp provider.

Complete request examples, role requirements, response envelopes, and common errors are documented in [API Reference](docs/API.md).

## Automated tests

Run the automated test suite:

```bash
npm --prefix backend test
```

The integration suite requires a dedicated PostgreSQL database whose name ends in `_test` (for example, `mamamed_test`). Create it and apply the schema before testing:

```bash
docker compose exec postgres psql -U postgres -d mamamed_db -c "CREATE DATABASE mamamed_test;"
docker compose exec -T postgres psql -U postgres -d mamamed_test < docs/resources/schema/schema.sql
```

In Git Bash, run `export DB_NAME=mamamed_test`, then `npm --prefix backend run seed:calendar`, `npm --prefix backend run db:migrate-reminders`, and `npm --prefix backend test`. In PowerShell, set `$env:DB_NAME = "mamamed_test"` first. Restore `DB_NAME=mamamed_db` before starting the development API. The test helper refuses to truncate any database whose name does not end in `_test`. The regression suite covers invalid input, account state, archived records, date boundaries, and mandatory password changes. **Latest local verification (27 December 2026):** `npm test` completed with 42 tests passed and 0 failed against the isolated `mamamed_test` PostgreSQL database. The latest GitHub Actions validation on `main` passed for Node.js 22 and 24, the backend dependency audit, and Docker Compose configuration and image builds. The production Compose file runs the backend and frontend containers only; it expects PostgreSQL to be provided externally and configured through the server's private `.env` file. The development Compose file includes PostgreSQL and pgAdmin.

Tests use synthetic data and must not use real patient information.

## Privacy, safety, and MVP limitations

- Mother records are restricted to the clinic associated with the authenticated staff member.
- Explicit consent is required before reminders can be scheduled or follow-up contact attempts can be recorded.
- Reminder messages are intended to be discreet and must not expose medical details.
- Reminder delivery is simulated in this academic MVP. No live SMS or WhatsApp provider is connected.
- Calendar rules must be reviewed and validated by qualified local health professionals before real-world clinical use.
- MamaMed does not diagnose, provide emergency triage, or replace professional medical advice.
- Use synthetic records only for development, demonstrations, and automated tests.

## Backend deployment

A production Docker image can be built from the repository root with:

```bash
docker build -f backend/Dockerfile -t mamamed-api ./backend
```

Provide `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_HOST`, `DB_PORT`, and `JWT_SECRET` as deployment environment variables. The host platform may provide `PORT`; the API accepts it as a fallback after `API_PORT`. Deploy the backend only after connecting a managed PostgreSQL database, applying the reviewed schema and idempotent setup scripts, and configuring secrets. Do not use real patient data in an unvalidated academic MVP.

## Project documentation

- [Project Definition Document](docs/resources/Project-definition-document/MamaMed-Prenatal-Companion.md)
- [API Reference](docs/API.md)
- [Backend API Audit — Phase 2](docs/API-AUDIT.md)
- [Documentation index](docs/README.md)
- [Sprint 6 — Mother registration and consent PR #46](https://github.com/Joshebirongo/mamamed-prenatal-companion/pull/46)
- [Sprint 6 — Visit calendar and management PR #47](https://github.com/Joshebirongo/mamamed-prenatal-companion/pull/47)
- [Sprint 6 — Reminder processing and missed-visit follow-up PR #55](https://github.com/Joshebirongo/mamamed-prenatal-companion/pull/55)

## Development workflow

Work is organized through GitHub Issues, issue-based feature branches, and pull requests. Each pull request should describe its scope, link the related issue, and state which automated tests or manual checks were actually completed.

For questions or review feedback, please use the repository's GitHub Issues and Pull Requests.

## Local application URLs

When the development services are running, open the application and API using these local addresses:

| Service | Local URL | Purpose |
|---|---|---|
| Frontend (React + Vite) | [http://localhost:5173](http://localhost:5173) | Main MamaMed web interface |
| Backend API | [http://localhost:7599](http://localhost:7599) | Express API base address used by the current local frontend configuration |
| Backend health check | [http://localhost:7599/health](http://localhost:7599/health) | Confirms that the API server is responding |
| API welcome route | [http://localhost:7599/api/](http://localhost:7599/api/) | Confirms that the API routes are available |

### Start the services

Start the backend from the repository root:

```bash
npm --prefix backend run dev
```

In a second terminal, start the frontend:

```bash
npm --prefix frontend run dev
```

The frontend is configured to call `http://localhost:7599/api` by default. If you change the backend port, update `VITE_API_URL` in `frontend/.env` and keep the backend CORS setting `FRONTEND_URL=http://localhost:5173` in the repository-root `.env` aligned with the frontend origin.

**Note:** These are local development addresses; they are not public deployment URLs. The backend defaults to port `3000` when no `API_PORT` or `PORT` is configured. The current frontend configuration uses port `7599`, so both services must use matching settings.


## Docker workflows

The repository provides two separate Compose configurations. The development stack contains **exactly four services** (backend, frontend, PostgreSQL, and pgAdmin). The production stack contains **exactly two services** (backend and frontend); production PostgreSQL must be provided separately, for example by a managed database service.

### Development stack

1. Copy `.env.example` to `.env` and replace every example password/secret with strong local values. In particular, set `DB_PASSWORD`, `PGADMIN_DEFAULT_PASSWORD`, and `JWT_SECRET`.
2. Start the complete development environment:

```bash
docker compose up --build -d
```

3. Follow service startup:

```bash
docker compose ps
docker compose logs -f backend frontend
```

Development URLs:

| Service | URL |
|---|---|
| React + Vite frontend | http://localhost:5173 |
| Backend API | http://localhost:7599 |
| Backend health | http://localhost:7599/health |
| pgAdmin | http://localhost:5050 |

The backend connects to PostgreSQL using the Compose service DNS name `postgres:5432`; it must not use `localhost` from inside its container. The browser accesses the API through the host-mapped API port. PostgreSQL and pgAdmin data are stored in named volumes. The frontend and backend source directories are mounted for development hot reload.

To stop the development containers without deleting database or pgAdmin data:

```bash
docker compose down
```

Do not use `docker compose down -v` unless you intentionally want to permanently delete the named volumes and their data.

### Production stack

The production Compose file deliberately does not start PostgreSQL or pgAdmin. Configure the root `.env` with the connection details of an already provisioned production PostgreSQL database, a strong `JWT_SECRET`, and any required application settings. In particular, `DB_HOST` must be the reachable database hostname from the backend container (not `127.0.0.1` unless the database is in that same container, which is not recommended).

Build and start the two production services:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

The frontend is served as a static production build by an unprivileged Nginx container on port 8080 internally (published as port 80 by default). Nginx proxies `/api/` and `/health` to the backend over the private Compose network, so browser clients never need to know the backend container hostname. The backend is not published directly to the host.

Inspect and stop production services:

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f
docker compose -f docker-compose.prod.yml down
```

### Compose validation and image builds

Validate each Compose configuration before starting it:

```bash
docker compose config
docker compose -f docker-compose.prod.yml config
docker compose build
docker compose -f docker-compose.prod.yml build
```

The backend and frontend Dockerfiles use separate development and production targets. Both images install dependencies from their committed lockfiles; the production backend excludes development dependencies and runs as the non-root Node user. Local `.env` files, dependencies, build outputs, tests, and Git metadata are excluded from the relevant build contexts. Runtime secrets are supplied through the environment and are not copied into images.

**Important:** Vite variables are embedded into the frontend bundle at build time and must never contain secrets. The production frontend uses the relative API path `/api`, routed by Nginx to the backend service.
