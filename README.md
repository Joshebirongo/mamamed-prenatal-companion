# MamaMed Prenatal Companion

A maternal and child health follow-up web application for expecting mothers and new parents, paired with a clinic dashboard.

MamaMed is designed for an initial pilot with partner clinics in the Democratic Republic of the Congo (DRC). It helps health workers organize maternal and child follow-up from pregnancy through the child's first two years.

> **Project status:** Academic MVP under development. This repository contains the backend implementation and project documentation. SMS and WhatsApp delivery is simulated; the application is not a medical diagnosis tool and does not replace care from qualified health professionals.

## The problem

Mothers may miss antenatal, postnatal, or immunization visits because dates are difficult to track and communication with health workers can be interrupted. Clinics may rely on paper registers and have difficulty identifying whom to contact after a missed visit.

MamaMed aims to make follow-up more consistent through a clinic-managed record, a visit calendar, discreet reminders, and tools for clinic staff.

## MVP scope

The current backend work focuses on:

- Staff authentication and role-based access.
- Clinic-scoped mother records.
- Explicit consent recording and consent withdrawal.
- Antenatal visit generation from the estimated due date (EDD).
- Postnatal and immunization visit generation from a child's date of birth.
- Visit retrieval, status management, and postponement.
- Reminder scheduling for two days and one day before a visit, subject to active consent.
- Simulated reminder processing with delivery status history.
- Clinic-scoped identification of overdue visits and follow-up attempt tracking.
- Audit records for important changes.

Administrative configuration and final MVP verification remain tracked separately in the project issues. Features described in the project document as **Version 2**—such as educational content, reports, and the danger-sign checker—are not part of the current MVP implementation.

## User roles

| Role | Main responsibilities |
|---|---|
| Health Worker / Midwife | Register and update mothers, manage consent, and record visit outcomes for their clinic. |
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
- **Automated tests:** Node.js built-in test runner

## Repository structure

```text
.
├── docs/
│   ├── management/       # Sprint plans and project management records
│   └── resources/        # Project definition and design resources
├── src/
│   ├── config/           # Database configuration
│   ├── controllers/      # HTTP request handlers
│   ├── middlewares/      # Authentication and authorization
│   ├── models/           # Sequelize models and associations
│   ├── routes/           # API route definitions
│   ├── scripts/          # Database maintenance and calendar seeding
│   └── services/         # Business logic
├── tests/                # Automated tests
├── .env.example          # Environment variable template
├── docker-compose.yml    # Local PostgreSQL service
└── package.json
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
git checkout feat/MPC-S06-5-reminders-follow-up
```

This feature branch includes the reminder processing and missed-visit follow-up work for issue #43.

### 2. Install dependencies

```bash
npm install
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

Update `.env` with your local PostgreSQL credentials and a private JWT secret. With the default Docker Compose configuration, set `DB_USER=postgres` and make `DB_PASSWORD` match `POSTGRES_ADMIN_PASSWORD`. Keep `DB_NAME`, `DB_HOST`, and `DB_PORT` consistent with the values in the example.

Never commit the real `.env` file or share production secrets.

### 4. Start PostgreSQL

```bash
docker compose up -d
```

Wait until the PostgreSQL container is healthy before running database commands. Ensure the base MamaMed database schema has been created using the database setup resources for this project.

### 5. Prepare calendar and reminder database features

On the current feature branch, run the setup scripts in this order:

```bash
npm run seed:calendar
npm run db:migrate-reminders
```

Run these against the intended development database. Do not run database setup scripts against production data.

### 6. Start the API

Development mode:

```bash
npm run dev
```

Or standard mode:

```bash
npm start
```

The API listens on port `3000` by default.

### 7. Check the API

- Health check: `GET http://localhost:3000/health`
- API welcome: `GET http://localhost:3000/api/`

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
| POST | `/api/mothers/:id/children` | Record a child's birth |
| GET | `/api/visits/mother/:motherId` | Retrieve a mother's visit calendar |
| GET | `/api/visits/:id` | Retrieve a visit |
| PATCH | `/api/visits/:id/status` | Record an eligible visit status |
| POST | `/api/visits/:id/postpone` | Postpone a visit to a future date |
| POST | `/api/visits/reminders/process` | Simulate delivery of due reminders for the authenticated clinic (health worker only) |
| GET | `/api/visits/follow-ups` | List overdue visits requiring clinic follow-up |
| POST | `/api/visits/follow-ups/:id/attempts` | Record a follow-up attempt (health worker only) |

Follow-up attempt body example:

```json
{
  "outcome": "CONTACTED",
  "level": "PHONE_CALL",
  "note": "Mother was reached."
}
```

Allowed outcomes: `CONTACTED`, `NO_ANSWER`, `RESCHEDULED`, `REFERRED`, `DECLINED`, and `RESOLVED`. Allowed contact levels: `PHONE_CALL`, `SMS`, `WHATSAPP`, and `IN_PERSON`. Active consent is checked before reminder processing and before recording a contact attempt. Reminder processing only records a simulated `sent` result; it does not contact an SMS or WhatsApp provider.

Request bodies and response examples are also documented in the relevant route/service implementation and pull requests.

## Automated tests

Run the automated test suite from the feature branch:

```bash
npm test
```

Tests use synthetic data and should not use real patient information. Record the actual test output when reporting verification; do not treat a successful manual API request as a substitute for the automated suite.

## Privacy, safety, and MVP limitations

- Mother records are restricted to the clinic associated with the authenticated staff member.
- Explicit consent is required before reminders can be scheduled.
- Reminder messages are intended to be discreet and must not expose medical details.
- Reminder delivery is simulated in this academic MVP. No live SMS or WhatsApp provider is connected.
- Calendar rules must be reviewed and validated by qualified local health professionals before real-world clinical use.
- MamaMed does not diagnose, provide emergency triage, or replace professional medical advice.
- Use synthetic records only for development, demonstrations, and automated tests.

## Project documentation

- [Project Definition Document](docs/resources/Project-definition-document/MamaMed-Prenatal-Companion.md)
- [Documentation index](docs/README.md)
- [Sprint 6 — Mother registration and consent PR #46](https://github.com/Joshebirongo/mamamed-prenatal-companion/pull/46)
- [Sprint 6 — Visit calendar and management PR #47](https://github.com/Joshebirongo/mamamed-prenatal-companion/pull/47)

## Development workflow

Work is organized through GitHub Issues, feature branches, and pull requests. Each pull request should describe its scope, link the related issue, and state which tests or manual checks were actually completed.

For questions or review feedback, please use the repository's GitHub Issues and Pull Requests.
