# Deployment Guide

Production deployment for the Workspace Engine monorepo.

> **AWS / 5,000+ concurrent users:** use the Terraform stack under [`terraform/`](./terraform/README.md)
> (ECS Fargate, RDS Proxy, ElastiCache, CloudFront, WAF). This document covers the
> Docker Compose path for smaller single-host / lab environments.

## Architecture (Docker Compose)

```
┌─────────────┐     ┌─────────────┐     ┌──────────────┐
│   Web       │────▶│   API       │────▶│  PostgreSQL  │
│  (Next.js)  │     │  (NestJS)   │     │              │
│  :4200      │     │  :3000      │     └──────────────┘
└─────────────┘     │             │     ┌──────────────┐
                    │             │────▶│    Redis     │
                    └─────────────┘     └──────────────┘
```

| Service    | Image                   | Port (default) |
| ---------- | ----------------------- | -------------- |
| `web`      | `smart-property-ai-web` | 4200           |
| `api`      | `smart-property-ai-api` | 3000           |
| `postgres` | `postgres:16-alpine`    | internal only  |
| `redis`    | `redis:7-alpine`        | internal only  |

## Prerequisites

- Docker 24+ and Docker Compose v2
- Domain with DNS (for real production)
- Stripe/Paystack keys (if using billing)

## Quick start (local production stack)

### 1. Configure environment

```bash
cp .env.production.example .env
```

Edit `.env` and set at minimum:

- `POSTGRES_PASSWORD` — strong database password
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — min 32 chars (`openssl rand -base64 48`)
- `NEXT_PUBLIC_API_URL` — public API URL clients will call
- `APP_URL` — public web URL (used for CORS and checkout redirects)

### 2. Build and start

```bash
pnpm docker:prod:build
pnpm docker:prod:up
```

Or manually:

```bash
docker compose -f docker/docker-compose.prod.yml --env-file .env build
docker compose -f docker/docker-compose.prod.yml --env-file .env up -d
```

### 3. Seed RBAC and addon catalog (first deploy only)

With the stack running and Postgres reachable:

```bash
# Point DATABASE_URL at the compose Postgres port if running seed from host:
export DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/workspace_engine
pnpm db:seed
```

> Postgres is not exposed in production compose by default. To seed from the host, temporarily add `ports: ['5432:5432']` to the postgres service, or run seed before switching to production networking.

### 4. Verify

```bash
curl http://localhost:3000/api/v1/health
# {"status":"ok","service":"workspace-engine-api"}

open http://localhost:4200
```

## Environment variables

| Variable                  | Required | Description                                               |
| ------------------------- | -------- | --------------------------------------------------------- |
| `POSTGRES_PASSWORD`       | Yes      | Database password                                         |
| `DATABASE_URL`            | Yes      | Auto-set in compose from postgres creds                   |
| `JWT_ACCESS_SECRET`       | Yes      | Min 32 characters                                         |
| `JWT_REFRESH_SECRET`      | Yes      | Min 32 characters                                         |
| `APP_URL`                 | Yes      | Web origin for CORS (e.g. `https://app.example.com`)      |
| `API_URL`                 | Yes      | API base URL                                              |
| `NEXT_PUBLIC_API_URL`     | Yes      | Baked into web image at **build** time                    |
| `NEXT_PUBLIC_ROOT_DOMAIN` | No       | Tenant subdomain root                                     |
| `RUN_MIGRATIONS`          | No       | Run `prisma migrate deploy` on API start (default `true`) |
| `STRIPE_*` / `PAYSTACK_*` | No       | Billing providers                                         |

See `.env.production.example` for the full list.

## Production domain setup

For `app.example.com` and `api.example.com`:

```env
APP_URL=https://app.example.com
API_URL=https://api.example.com
NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
NEXT_PUBLIC_ROOT_DOMAIN=example.com
ROOT_DOMAIN=example.com
```

Rebuild the web image after changing `NEXT_PUBLIC_*` variables:

```bash
pnpm docker:prod:build
pnpm docker:prod:up
```

Place a reverse proxy (Nginx, Caddy, Traefik) in front of the stack for TLS termination. Example Caddy:

```
app.example.com {
  reverse_proxy localhost:4200
}

api.example.com {
  reverse_proxy localhost:3000
}
```

Configure Stripe/Paystack webhooks to:

- `https://api.example.com/api/v1/webhooks/stripe`
- `https://api.example.com/api/v1/webhooks/paystack`

## Database migrations

Migrations run automatically when the API container starts (`RUN_MIGRATIONS=true`).

To run manually:

```bash
pnpm db:migrate:deploy
```

To disable auto-migrate (e.g. when using a separate migration job):

```env
RUN_MIGRATIONS=false
```

## Useful commands

```bash
pnpm docker:prod:logs          # tail all service logs
pnpm docker:prod:down          # stop stack

# Rebuild a single service
docker compose -f docker/docker-compose.prod.yml --env-file .env build api
docker compose -f docker/docker-compose.prod.yml --env-file .env up -d api
```

## CI/CD

GitHub Actions runs lint, test, and build on every PR. On `main`, it also verifies Docker images build successfully.

For registry-based deploys, push images and pull on your server:

```bash
docker tag smart-property-ai-api:latest registry.example.com/smart-property-ai-api:latest
docker push registry.example.com/smart-property-ai-api:latest
```

## Development vs production compose

| File                             | Purpose                                     |
| -------------------------------- | ------------------------------------------- |
| `docker/docker-compose.yml`      | Local infra only (Postgres, Redis, Mailhog) |
| `docker/docker-compose.dev.yml`  | Infra + api/web with `full` profile         |
| `docker/docker-compose.prod.yml` | Full production stack                       |

Local development:

```bash
pnpm docker:up          # infra only
pnpm dev:api            # API on :3000
pnpm dev:web            # Web on :4200
```

## Troubleshooting

**API fails on startup — environment validation**

Check API logs: `docker logs smart-property-ai-api`. Ensure JWT secrets are at least 32 characters.

**Web shows wrong API URL**

`NEXT_PUBLIC_*` vars are embedded at image build time. Rebuild the web image after changing them.

**Migrations fail**

Ensure Postgres is healthy: `docker compose -f docker/docker-compose.prod.yml ps`

**Port conflicts**

Override ports in `.env`:

```env
API_PORT=3001
WEB_PORT=4201
```
