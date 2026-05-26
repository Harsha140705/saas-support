# Deployment Guide

## Staging with Docker Compose (production file)

1. Copy and configure secrets:

```bash
cp apps/backend/.env.example apps/backend/.env
# Set MONGO_ROOT_PASSWORD, JWT_SECRET_KEY, CORS_ORIGINS, FRONTEND_URL
```

2. Build and start:

```bash
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

3. Open `http://localhost` (or `HTTP_PORT`).

## Environment checklist

| Variable | Required | Notes |
|----------|----------|-------|
| `JWT_SECRET_KEY` | Yes | Strong random value in production |
| `MONGO_ROOT_PASSWORD` | Yes | MongoDB root password |
| `CORS_ORIGINS` | Yes | Public frontend origin(s) |
| `FRONTEND_URL` | Yes | Used in transactional emails |
| `REDIS_URL` | Yes | ARQ workers + SLA jobs |
| `SENDGRID_API_KEY` | Optional | Email; logs when unset |
| `S3_BUCKET_NAME` | Optional | Attachments; stub when unset |
| `STRIPE_*` | Optional | Billing |

## CI

GitHub Actions runs backend pytest (MongoDB + Redis services) and frontend `pnpm type-check` on push/PR.

## Module Federation in production

For full MFE production deploy, either:

- Serve all MFE `remoteEntry.js` assets on a CDN and set `VITE_MFE_*_URL` at shell build time, or
- Run all remotes behind the same origin with path-based routing.

The included `apps/shell/Dockerfile` builds the shell host; extend the build stage to produce and copy all remote `dist/` folders when moving to multi-MFE production hosting.
