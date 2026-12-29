# MamaMed DevOps and Container Delivery

## Architecture

MamaMed is a JavaScript application with a React/Vite frontend, an Express API on Node.js 22, and PostgreSQL accessed through Sequelize. The repository already contains multi-stage Dockerfiles:

- `backend/Dockerfile`: development and production targets. The production target installs production dependencies only and starts the API with `npm start`.
- `frontend/Dockerfile`: development, build, and production targets. The production target serves the Vite build with the unprivileged NGINX image on container port `8080`.
- `backend/.dockerignore` and `frontend/.dockerignore`: exclude environment files, dependencies, test/build artifacts, and Git metadata from their respective build contexts.
- `docker-compose.yml`: local development stack (PostgreSQL, backend, frontend, and pgAdmin).
- `docker-compose.prod.yml`: production application containers using prebuilt GHCR images and an externally provisioned PostgreSQL database.

The production frontend NGINX configuration proxies `/api/` and `/health` to the Compose service named `backend`. Therefore, the supplied production Compose configuration is intended to run both application containers on the same Docker Compose network. It does not provision a database.

## GHCR image names

The workflow derives the lowercase owner and repository names from GitHub metadata. For this repository, the images resolve to:

- `ghcr.io/joshebirongo/mamamed-prenatal-companion-backend`
- `ghcr.io/joshebirongo/mamamed-prenatal-companion-frontend`

Do not hardcode credentials or deployment URLs into either image.

## GitHub Actions workflow

Workflow: `.github/workflows/docker-publish.yml`

Triggers and behavior:

| Event | Behavior |
|---|---|
| Pull request targeting `main` | Builds both production Docker targets to validate them. Does not log in to GHCR or push images. |
| Push/merge to `main` | Builds and publishes both images to GHCR. |
| Push of a tag matching `v*` | Builds and publishes both images with the release tag. |

Published tags include the full Git commit SHA. A successful build from `main` also receives `latest`. A version-tag build receives the matching version tag and SHA; it does not move `latest`.

BuildKit GitHub Actions cache is enabled independently for frontend and backend.

The workflow uses the automatically provided `GITHUB_TOKEN`; no personal access token is required for publishing. The publishing jobs request `contents: read` and `packages: write`. In repository settings, ensure Actions are allowed to create and write packages. The workflow associates images with the repository through OCI labels generated from GitHub metadata where supported by the metadata action.

The existing `.github/workflows/ci.yml` remains responsible for the project's Node-based tests, frontend build, and backend dependency audit. Docker image validation is an additional workflow.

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
| `FRONTEND_HOST_PORT` | Host port for NGINX; defaults to `8080` |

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

## Render and other hosting platforms

Do not assume that Render automatically deploys GHCR images. Confirm that the selected Render service type supports deploying an existing private or public GHCR image, and configure registry credentials if required by the platform.

The two images can be deployed as separate Docker services only if the frontend can reach the backend through a configured public API/proxy URL. The current production NGINX configuration proxies to the Compose-only hostname `backend`; that hostname is available when both containers run in the same Compose network, but is not automatically resolvable between independent Render services. For separate services, configure a supported NGINX upstream/proxy target for the backend's deployed URL and ensure the backend `FRONTEND_URL` matches the frontend's public origin. Do not publish the database port publicly.

Configure all database and JWT values as private service environment variables. Use HTTPS, managed database backups, access controls, and a unique strong JWT secret. Never place backend secrets in `VITE_*` frontend build variables: Vite values are embedded in browser-delivered assets.

## Security and operational notes

- Never commit `.env`, database dumps, passwords, tokens, or real patient information.
- The Docker build contexts exclude `.env` files through the existing `.dockerignore` files.
- Keep PostgreSQL private; only the backend needs database connectivity.
- Prefer deploying a specific commit-SHA image tag rather than relying only on mutable `latest`.
- Validate the database migration and rollback/backup plan before each production update.
- MamaMed is an academic MVP, not a certified clinical system. Use synthetic data only until clinical, privacy, security, legal, and regulatory reviews are completed.
