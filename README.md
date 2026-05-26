# SaaS Support Ticket System

A multi-tenant support platform built as a **pnpm monorepo** with **Vite Module Federation** microfrontends and a **FastAPI** backend.

---

## Architecture

```mermaid
graph TD
    User((User)) --> Shell[Shell :3000]
    Shell --> Tickets[Tickets MFE :3001]
    Shell --> Dashboard[Dashboard MFE :3002]
    Shell --> Notifications[Notifications MFE :3003]
    Shell --> Analytics[Analytics MFE :3004]
    Shell --> Admin[Admin MFE :3005]
    Shell --> Portal[Customer Portal :3006]
    Shell & Tickets & Dashboard & Admin & Portal --> API[FastAPI :8000]
    API --> Mongo[(MongoDB)]
    API --> Redis[(Redis)]
    API --> Workers[ARQ Workers]
```

### Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite Module Federation, Redux Toolkit, Tailwind |
| Backend | FastAPI, MongoDB (Beanie ODM), Redis, ARQ |
| Auth | JWT, bcrypt, TOTP MFA |
| Charts | Recharts |
| Monorepo | pnpm workspaces |

---

## Project structure

### `apps/`

| App | Port | Role |
|-----|------|------|
| `shell/` | 3000 | Host: auth, layout, routing |
| `tickets/` | 3001 | Ticket CRUD, Kanban, comments |
| `dashboard/` | 3002 | Agent KPIs |
| `analytics/` | 3004 | Metrics & exports |
| `admin/` | 3005 | Users, teams, SLA, webhooks |
| `notifications/` | 3003 | Notification inbox |
| `customer-portal/` | 3006 | Customer ticket list & detail |
| `backend/` | 8000 | REST API + WebSockets |

### `packages/`

| Package | Purpose |
|---------|---------|
| `store/` | Redux slices + RTK Query APIs (single source of truth) |
| `ui/` | Shared design system |
| `types/` | TypeScript contracts |
| `hooks/` | Auth, WebSocket, utilities |
| `config/` | ESLint, Tailwind, TS presets |
| `utils/` | Date/SLA helpers |

---

## Getting started

### Prerequisites

- Node.js 20+, pnpm 9+
- Python 3.11+
- Docker & Docker Compose (MongoDB, Redis, backend)

### Setup

```bash
git clone https://github.com/Harsha140705/saas-support.git
cd saas-support
pnpm install
```

**Backend** (`apps/backend/.env`):

```bash
cp apps/backend/.env.example apps/backend/.env
```

**Shell** (`apps/shell/.env`):

```bash
cp apps/shell/.env.example apps/shell/.env
```

### Run locally

```bash
# Infrastructure + API
docker compose up -d

# All frontend MFEs
pnpm dev

# Backend only (alternative)
pnpm dev:backend
```

| Command | Description |
|---------|-------------|
| `pnpm dev` | All MFEs + shell (ports 3000–3006) |
| `pnpm dev:backend` | FastAPI with reload on :8000 |
| `pnpm build` | Build packages + apps |
| `pnpm type-check` | TypeScript across workspace |
| `cd apps/backend && python -m pytest` | Backend tests |

API docs: http://localhost:8000/api/docs

---

## Security

- Tenant context is bound to the JWT; `X-Tenant-ID` cannot access another tenant (super-admin may override).
- Email verification is required before login.
- Production error responses do not leak exception details.

---

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for `docker-compose.prod.yml` and environment variables.

---

## License

Proprietary. All rights reserved.
