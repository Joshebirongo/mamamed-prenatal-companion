# MamaMed DevOps and Container Delivery

## Architecture

MamaMed is a JavaScript application with a React/Vite frontend, an Express API on Node.js 22, and PostgreSQL accessed through Sequelize. The repository already contains multi-stage Dockerfiles:

- `backend/Dockerfile`: development and production targets. The production target installs production dependencies only and starts the API with `npm start`.
- `frontend/Dockerfile`: development, build, and production targets. The production target serves the Vite build with the unprivileged NGINX image on container port `8080`.
- `backend/.dockerignore` and `frontend/.dockerignore`: exclude environment files, dependencies, test/build artifacts, and Git metadata from their respective build contexts.
- `docker-compose.yml`: local development stack (PostgreSQL, backend, frontend, and pgAdmin).
- `docker-compose.prod.yml`: production application containers using prebuilt GHCR images and an externally provisioned PostgreSQL database.

The production frontend NGINX configuration is rendered at container startup from `frontend/default.conf.template`. It reads `BACKEND_UPSTREAM` and `PORT` at runtime, so the same frontend image works in local production Compose and as a separate Render web service. The production Compose configuration runs both application containers on one private Docker network and expects an externally managed PostgreSQL database; it does not provision or publicly expose a database.

## GHCR image names

The workflow derives the lowercase owner and repository names from GitHub metadata. For this repository, the images resolve to:

- `ghcr.io/joshebirongo/mamamed-prenatal-companion-backend`
- `ghcr.io/joshebirongo/mamamed-prenatal-companion-frontend`

Do not hardcode credentials or deployment URLs into either image.

## GitHub Actions workflow

Two workflows are used so that pull-request validation never receives package-write permission:

- `.github/workflows/docker-validation.yml` runs for pull requests targeting `main`. It validates both Compose files, builds both production Docker targets without publishing, starts the local development Compose stack, and performs service smoke checks.
- `.github/workflows/docker-publish.yml` runs only on pushes to `main` and tags matching `v*`. It authenticates to GHCR with `GITHUB_TOKEN` and publishes the two production images.

Main-branch publishing creates a `sha-<full-commit-sha>` tag and updates `latest` only after the main-branch image build succeeds. A `v*` release event publishes the matching version tag only; it does not move `latest` or republish the SHA tag, avoiding duplicate SHA publication when a release points to an already-published main commit.

BuildKit GitHub Actions cache is enabled independently for frontend and backend.

The publishing jobs request `contents: read` and `packages: write`. In repository settings, ensure Actions are allowed to create and write packages. The metadata action adds OCI labels from GitHub metadata to associate image information with the source repository where supported.

The existing `.github/workflows/ci.yml` remains responsible for the project's Node-based tests, frontend build, and backend dependency audit.

## Pull images locally

For public packages:

```bash
docker pull ghcr.io/joshebirongo/mamamed-prenatal-companion-backend:latest
docker pull ghcr.io/joshebirongo/mamamed-prenatal-companion-frontend:latest
```

For private packages, authenticate with a GitHub account/token that has package read access:

```bash
echo YOUR_GITHUB_TOKEN | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
```

Use a fine-grained credential with the minimum required package read access, store it securely, and never commit it.

## Production Docker Compose

The production Compose file pulls published images; it does not build from local source. It expects a managed PostgreSQL database and these variables to be supplied securely by the deployment environment:

| Variable | Purpose |
|---|---|
| `GHCR_OWNER` | Lowercase GitHub owner/package namespace |
| `GHCR_REPOSITORY` | Lowercase repository name, without owner |
| `IMAGE_TAG` | Image tag to deploy; defaults to `latest`. Prefer the immutable commit SHA for controlled releases. |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Managed PostgreSQL connection |
| `JWT_SECRET` | Strong private signing secret |
| `FRONTEND_URL` | Public origin of the frontend, used by backend CORS |
| `BACKEND_UPSTREAM` | Backend origin used by frontend NGINX; defaults to `http://backend:3000` in Compose |
| `FRONTEND_PORT` | NGINX container listen port in Compose; defaults to `8080` |
| `FRONTEND_HOST_PORT` | Host port mapped to NGINX; defaults to `8080` |

Example environment setup (use a protected environment file outside version control or the host's secret manager):

```dotenv
GHCR_OWNER=joshebirongo
GHCR_REPOSITORY=mamamed-prenatal-companion
IMAGE_TAG=latest
DB_HOST=your-managed-postgres-host
DB_PORT=5432
DB_NAME=your_database
DB_USER=your_database_user
DB_PASSWORD=replace_with_a_secret
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=https://your-frontend-domain.example
BACKEND_UPSTREAM=http://backend:3000
FRONTEND_PORT=8080
FRONTEND_HOST_PORT=8080
```

Start the production stack:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
```

For a private GHCR package, run `docker login ghcr.io` on the deployment host before pulling. Use the same `IMAGE_TAG` for both images so that the frontend and backend come from the same release.

The backend image runs its existing `prestart` setup command before the API. Review migration behavior and take a database backup before deploying a new version. Provision backups and monitoring for the managed database separately.

## Render deployment (prebuilt GHCR images)

Render supports image-backed web services that pull prebuilt images from GHCR. Public images can be pulled directly. For private packages, create a Render registry credential for `ghcr.io` using the GitHub account name and a GitHub token with `read:packages` permission. Do not reuse the publishing `GITHUB_TOKEN`; it is scoped to Actions.

Create two Render **Web Services** using **Existing Image**:

### Backend service

- Image: `ghcr.io/joshebirongo/mamamed-prenatal-companion-backend:<commit-sha>`
- Health check path: `/health`
- Environment variables: `NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, and `FRONTEND_URL`.
- Render supplies `PORT`; the backend now prioritizes this value over `API_PORT`.
- Use the Render PostgreSQL internal hostname and keep the database private. Configure database SSL only if required by the selected database connection endpoint/provider.

### Frontend service

- Image: `ghcr.io/joshebirongo/mamamed-prenatal-companion-frontend:<same-commit-sha>`
- Health check path: `/`
- Set `BACKEND_UPSTREAM=https://<your-backend-service>.onrender.com`.
- Render supplies `PORT`; NGINX now renders its listen port from this variable at container startup.
- The frontend calls the same-origin `/api` path; NGINX proxies it to `BACKEND_UPSTREAM`. No backend URL or secret is embedded in the Vite bundle.

Use the exact same immutable commit-SHA tag for both services to ensure they run the same source revision. Configure `FRONTEND_URL` on the backend to the frontend's public HTTPS origin. Because browser requests go to the frontend origin and NGINX proxies server-to-server, normal browser API traffic is same-origin; retain the backend CORS allowlist for any separately authorized direct API clients.

### Updating image-backed services

Render image-backed services do not automatically redeploy when a new image is pushed to GHCR. Trigger a deploy from the Render dashboard or configure a Render deploy hook after the GHCR publishing workflow succeeds. Render supports selecting a tag or digest through the deploy hook's `imgURL` parameter. Keep the image digest available for rollbacks.

### Production safeguards

- Configure all database and JWT values as private service environment variables.
- Use HTTPS, managed database backups, access controls, and a unique strong JWT secret.
- Never place backend secrets in `VITE_*` frontend build variables: Vite values are embedded in browser-delivered assets.
- The backend's `prestart` runs database setup/migrations. Back up the database and review migration behavior before each release.
- Do not use real patient data in this academic MVP; use synthetic demonstration data until privacy, security, clinical, legal, and regulatory reviews are complete.

## Security and operational notes

- Never commit `.env`, database dumps, passwords, tokens, or real patient information.
- The Docker build contexts exclude `.env` files through the existing `.dockerignore` files.
- Keep PostgreSQL private; only the backend needs database connectivity.
- Prefer deploying a specific commit-SHA image tag rather than relying only on mutable `latest`.
- Validate the database migration and rollback/backup plan before each production update.
- MamaMed is an academic MVP, not a certified clinical system. Use synthetic data only until clinical, privacy, security, legal, and regulatory reviews are completed.
