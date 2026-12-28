# MamaMed Backend

Node.js / Express API for MamaMed Prenatal Companion.

## Local development

From the repository root:

```bash
npm --prefix backend ci
npm --prefix backend run dev
```

The backend loads environment variables from the repository-root `.env` by default. Set `ENV_FILE` to override that path. In deployment, inject environment variables through the hosting platform; do not upload a real `.env` file.

## Database setup

The PostgreSQL schema remains in `docs/resources/schema/schema.sql` at the repository root. Before running `seed:admin`, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) in the private root `.env`. The command creates the role catalog and the first system administrator only if no administrator exists; the account must change its password at first login. Start the root Docker Compose database and apply the schema from the repository root:

```bash
docker compose up -d
docker compose exec -T postgres psql -U postgres -d mamamed_db < docs/resources/schema/schema.sql
npm --prefix backend run seed:admin
npm --prefix backend run seed:calendar
npm --prefix backend run db:migrate-reminders
```

## Tests

Use a dedicated database whose name ends with `_test`:

```bash
npm --prefix backend test
```

The integration test helper refuses to truncate a database without the `_test` suffix.

## Container image

Build from the repository root:

```bash
docker build -f backend/Dockerfile -t mamamed-api ./backend
```

The container listens on `PORT` (or `API_PORT`) and expects database credentials and `JWT_SECRET` from its runtime environment.
