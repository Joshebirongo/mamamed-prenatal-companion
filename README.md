# MamaMed Prenatal Companion

**A maternal and child health follow-up platform for clinics.**

MamaMed helps clinic teams coordinate care from pregnancy through a child's first two years. The application combines clinic-managed mother records, automatically generated visit calendars, consent-based reminders, missed-visit follow-up, and role-based administration.

> **Project status:** Completed academic MVP. The application is intended for development, demonstration, and academic evaluation. It is not a certified clinical system and is not ready for use with real patient data without clinical, security, privacy, and regulatory review.

## Overview

Missed antenatal, postnatal, and immunization visits can interrupt continuity of care. MamaMed gives authorized clinic staff a shared workspace to maintain records, plan visits, review reminders, and follow up on missed appointments.

The platform is designed for an initial pilot context in the Democratic Republic of the Congo (DRC), with an English/French interface.

## MVP capabilities

### Maternal and child records
- Register mothers with explicit consent and clinic assignment.
- Maintain mother records and record a child's birth.
- Withdraw consent, archive the record, and stop pending reminders.
- Process a complete record-deletion request with minimal, non-identifying audit metadata.

### Visit calendar and reminders
- Generate antenatal visits from the estimated due date.
- Generate postnatal and immunization visits from the child's date of birth.
- Configure calendar rules and manage visit status or postponement.
- Schedule reminders for two days and one day before a visit, subject to active consent.
- Maintain reminder history and simulate delivery outcomes.

### Clinic follow-up
- Separate overdue visits awaiting attendance confirmation from confirmed absences.
- Create clinic-scoped follow-up cases for eligible missed visits.
- Record contact attempts, outcomes, and attempt limits.
- Escalate cases that remain unreachable for manager review.

### Access control and administration
- Authenticate staff with role-based authorization.
- Scope mother records and operational data to the user's clinic.
- Allow clinic managers to create and deactivate health-worker accounts.
- Allow system administrators to manage clinics, manager/NGO accounts, calendar rules, and operational settings.
- Keep privacy-conscious audit history without exposing patient details to system administrators.

## User roles

| Role | Responsibilities |
|---|---|
| **Health Worker / Midwife** | Register and update mothers, manage consent, record visit outcomes, process reminder simulations, and record follow-up attempts for the assigned clinic. |
| **Clinic Manager** | Read clinic records and operational history, review follow-up cases, and manage health-worker accounts for their clinic. |
| **System Administrator** | Manage platform configuration, clinics, and platform accounts. This role has no access to mothers' personal records. |

Mothers are beneficiaries of the service and do not need an application login in this MVP.

## Technology

| Layer | Technologies |
|---|---|
| Backend runtime | Node.js, JavaScript ES modules |
| API | Express |
| Database | PostgreSQL |
| ORM | Sequelize |
| Authentication | JWT, bcrypt |
| Frontend | React, Vite, Tailwind CSS, React Router |
| HTTP client and icons | Axios, Lucide React |
| Local environment | Docker Compose |
| Automated tests | Node.js built-in test runner, Supertest |

## Repository structure

```text
.
├── backend/                 # Express API, Sequelize models, services and tests
├── frontend/                # React + Vite application
├── docs/
│   ├── API.md               # API contract and role requirements
│   ├── API-AUDIT.md         # Backend API audit
│   └── resources/           # Project definition and PostgreSQL schema
├── .env.example             # Environment variable template
├── docker-compose.yml       # Development services
├── docker-compose.prod.yml  # Production-oriented app containers
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or later and npm
- Docker Desktop with Docker Compose
- Git

### 1. Clone and install

```bash
git clone https://github.com/Joshebirongo/mamamed-prenatal-companion.git
cd mamamed-prenatal-companion
npm --prefix backend ci
npm --prefix frontend ci
```

### 2. Configure the environment

Copy the root environment template:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux / Git Bash**
```bash
cp .env.example .env
```

Configure the PostgreSQL credentials, a strong private `JWT_SECRET`, and the required local application settings in `.env`. Never commit the real `.env` file or place backend secrets in frontend `VITE_` variables.

### 3. Start the development database

```bash
docker compose up -d postgres
```

For a fresh local database, apply the committed schema:

```bash
docker compose exec -T postgres psql -U postgres -d mamamed_db < docs/resources/schema/schema.sql
```

Replace `mamamed_db` if your configured database uses another name. Do not apply development setup commands to production data.

### 4. Prepare application data

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the private root `.env`. Use a strong password of at least 12 characters.

```bash
npm --prefix backend run db:migrate
npm --prefix backend run seed:admin
npm --prefix backend run seed:calendar
```

The migration runner records applied migrations and safely upgrades supported existing schemas. The calendar seed is idempotent. The initial administrator must change the temporary password at first login.

### 5. Run the application

Start the backend:

```bash
npm --prefix backend run dev
```

In a second terminal, start the frontend:

```bash
npm --prefix frontend run dev
```

The default local addresses are:

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| API health check | http://localhost:3000/health |
| API welcome route | http://localhost:3000/api/ |

Set `API_PORT` (or `PORT` as a fallback) in the root `.env` if the API should use another port. Set `VITE_API_URL` in `frontend/.env` to the matching API base URL, and set `FRONTEND_URL` in the root `.env` to the frontend origin. The browser must be able to reach the configured API address.

For the complete containerized development stack, including PostgreSQL and pgAdmin, run:

```bash
docker compose up --build -d
docker compose ps
```

## Visit status conventions

Visit statuses are stored and returned in uppercase across the database, Sequelize model, and API:

- `PLANNED`
- `ATTENDED`
- `ABSENT`
- `POSTPONED`
- `CLOSED`

The Sequelize model normalizes incoming values and validates the allowed set. Database migration `003_visit_status_consistency` normalizes supported legacy values and adds a PostgreSQL check constraint. The frontend compares normalized values and displays localized labels.

Reminder statuses and follow-up case statuses have their own lifecycle values; they are not interchangeable with visit statuses.

## API and documentation

The API uses JSON. Protected routes require a valid JWT in the `Authorization: Bearer <token>` header.

- [API reference](docs/API.md)
- [Project definition document](docs/resources/Project-definition-document/MamaMed-Prenatal-Companion.md)
- [Backend API audit](docs/API-AUDIT.md)
- [Documentation index](docs/README.md)
- [Frontend guide](frontend/README.md)

The API reference documents endpoints, request bodies, response formats, and role requirements.

## Automated tests and quality checks

Run the backend test suite:

```bash
npm --prefix backend test
```

The integration tests require a dedicated PostgreSQL database whose name ends in `_test`. Create and prepare that database separately; never point test cleanup scripts at a development or production database.

Example using Git Bash:

```bash
docker compose exec postgres psql -U postgres -d mamamed_db -c "CREATE DATABASE mamamed_test;"
docker compose exec -T postgres psql -U postgres -d mamamed_test < docs/resources/schema/schema.sql
export DB_NAME=mamamed_test
npm --prefix backend run db:migrate
npm --prefix backend run seed:calendar
npm --prefix backend test
```

In PowerShell, set `$env:DB_NAME = "mamamed_test"` before running the backend commands. Restore the normal development database name before starting the development API.

Build the frontend:

```bash
npm --prefix frontend run build
```

Use synthetic records only in development, demonstrations, and automated tests.

## Privacy, safety, and limitations

- Clinic-scoped authorization is enforced by the backend; frontend route visibility is not a substitute for API authorization.
- Explicit consent is required before reminders are scheduled or follow-up contact attempts are recorded.
- Reminder delivery is simulated. No live SMS or WhatsApp provider is connected.
- MamaMed does not diagnose, triage emergencies, or replace qualified medical care.
- Calendar rules must be reviewed against local clinical protocols by qualified health professionals before any real-world use.
- The application has not been certified for clinical deployment. A real pilot requires appropriate security testing, privacy and legal review, clinical validation, operational monitoring, and a production data-retention policy.
- Use synthetic data only until those reviews and safeguards are complete.

## Deployment notes

The repository includes a production-oriented Docker Compose configuration for the backend and frontend. It expects PostgreSQL to be provisioned separately and configured through private environment variables.

Before deployment:
1. Provision and secure a managed PostgreSQL database.
2. Review and apply the database schema and migrations.
3. Configure strong secrets and the allowed frontend origin.
4. Build and validate both application images.
5. Enable HTTPS, backups, monitoring, and an operational recovery plan.
6. Complete clinical, privacy, legal, and security reviews before handling real patient information.

## Development workflow

Development is organized through GitHub Issues, issue-specific branches, and pull requests. Changes should be reviewed and validated before merging into `main`. Do not commit credentials, real patient information, local environment files, or generated build artifacts.

---

**MamaMed Prenatal Companion — Academic MVP**  
Built as a full-stack capstone project.
