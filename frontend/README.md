# MamaMed Frontend

React + Vite web client for the MamaMed maternal and child health follow-up MVP.

## Stack

- React 18 and Vite
- Tailwind CSS 4 (utility layer) with MamaMed theme tokens
- React Router 7
- Axios
- Lucide React icons

## Features implemented

- Staff sign-in using the existing `POST /api/auth/login` endpoint.
- Mandatory password-change flow using `POST /api/auth/change-password`.
- JWT bearer token attached to protected API requests.
- Role-aware clinic workspace for `HEALTH_WORKER` and `CLINIC_MANAGER`.
- Clinic dashboard using mother records, visit calendars and follow-up API data.
- Mother list, registration, detail, update, consent withdrawal and child-birth recording.
- Mother visit calendar with visit status updates and postponement.
- Missed-visit list and contact-attempt recording.
- Manual due-reminder processing. Delivery remains simulated by the backend.
- English/French interface switch.
- Dark/light appearance switch. Dark is the default.
- Responsive sidebar and layouts for desktop and mobile.

## Run locally

From the repository root:

```bash
cp frontend/.env.example frontend/.env
npm --prefix frontend install
npm --prefix frontend run dev
```

Vite normally serves the client at `http://localhost:5173`.

Configure `VITE_API_URL` in `frontend/.env`. For the current local backend setup:

```env
VITE_API_URL=http://localhost:7599/api
```

Never place database passwords, JWT secrets, provider credentials, or other backend secrets in Vite variables. Variables prefixed with `VITE_` are included in browser code.

## Backend connection and CORS

The API must be running and reachable from the browser. Set `FRONTEND_URL=http://localhost:5173` in the repository-root `.env` file. For a deployed frontend, set this variable to its exact origin (scheme + host + optional port). Multiple origins can be comma-separated.

The API only allows origins listed in `FRONTEND_URL`. Rebuild/restart the backend after changing its CORS configuration or environment.

## Roles and available endpoints

| UI feature | API endpoint(s) | Permission |
|---|---|---|
| Sign in | `POST /auth/login` | Public |
| Change password | `POST /auth/change-password` | Authenticated |
| Dashboard | `GET /mothers`, `GET /visits/follow-ups`, `GET /visits/mother/:motherId` | Health worker, clinic manager |
| Mother list/detail | `GET /mothers`, `GET /mothers/:id` | Health worker, clinic manager |
| Register mother | `POST /mothers` | Health worker |
| Edit mother | `PUT /mothers/:id` | Health worker |
| Withdraw consent | `POST /mothers/:id/consent/withdraw` | Health worker |
| Record birth | `POST /mothers/:id/children` | Health worker |
| Visit calendar | `GET /visits/mother/:motherId` | Health worker, clinic manager |
| Update/postpone visit | `PATCH /visits/:id/status`, `POST /visits/:id/postpone` | Health worker |
| Follow-ups | `GET /visits/follow-ups` | Health worker, clinic manager |
| Record follow-up attempt | `POST /visits/follow-ups/:id/attempts` | Health worker |
| Process due reminders | `POST /visits/reminders/process` | Health worker |

The frontend intentionally does not invent a clinic-team management page or a reminder history page because the current backend does not expose those read endpoints. System administrators are directed to an access notice because this MVP API does not expose system administration endpoints.

## Build

```bash
npm --prefix frontend run build
```

The production output is written to `frontend/dist`.

## Important limitations

- The frontend is connected to the existing API contract; it does not change backend business rules.
- Reminder delivery is simulated. No SMS or WhatsApp provider is contacted.
- The dashboard loads visit calendars for up to the first 30 mother records because the current API does not provide a clinic-wide visit-list endpoint. It must not be treated as a complete clinic-wide reporting view.
- The JWT is stored in browser local storage to match the existing bearer-token API design. A production deployment should be served over HTTPS and should consider a stronger session architecture.
- Use synthetic data for development and demonstration. The app is not a medical diagnosis or emergency-triage tool.
