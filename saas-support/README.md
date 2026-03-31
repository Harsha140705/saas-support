# SaaS Support Ticket System 🚀

A high-performance, multi-tenant Microfrontend (MFE) and Microservices platform for enterprise-grade customer support.

---

## 🏗️ Technical Architecture

### Core Stack
- **Frontend**: Vite Module Federation (1 Host, 6 MFEs), React 18, Redux Toolkit (RTK Query), Tailwind CSS.
- **Backend**: FastAPI (Python 3.11+), MongoDB Beanie (ODM), MongoDB Atlas Cloud.
- **Infrastructure**: PNPM Workspaces, Docker Compose, WebSocket real-time presence/notifications.

### Monorepo Structure
```text
├── apps/
│   ├── shell/           # The Host application (Auth, Routing, Layout)
│   ├── dashboard/       # Agent landing page & stats
│   ├── tickets/         # Core ticket management, Kanban, Conversations
│   ├── analytics/       # Advanced D3/Recharts data visualization
│   ├── admin/           # RBAC, Teams, SLA Policies, Webhooks
│   ├── notifications/   # Real-time event drawer
│   ├── customer-portal/ # 🆕 Client-facing support area
│   └── backend/         # FastAPI microservice
├── packages/
│   ├── config/          # Shared Tailwind, ESLint, and Vite config
│   ├── store/           # Centralized Redux Store & API client (RTK Query)
│   ├── ui/              # High-fidelity React Design System
│   ├── hooks/           # Shared business logic hooks (useAuth, useWS)
│   ├── types/           # Unified TypeScript interfaces
│   └── utils/           # Shared helper functions (Date, SLA calc)
```

---

## ✨ Key Features

- **Multi-Tenant Isolation**: X-Tenant-ID header based database & routing isolation.
- **SLA Rule Engine**: Real-time resolution/response timers with automated breach warnings.
- **Interactive Kanban**: Drag-and-drop ticket lifecycle management.
- **Analytics Suite**: 9+ interactive charts with CSV export background workers.
- **Admin Control Plane**: Team auditing, Webhook management with HMAC signing, and User management.
- **Real-Time Engine**: WebSocket-driven teammate presence and instant push notifications.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ & PNPM 8+
- Python 3.11+
- MongoDB Atlas account (or local MongoDB 7+)

### 1. Repository Setup
```bash
git clone https://github.com/Harsha140705/saas-support.git
cd saas-support
pnpm install
```

### 2. Backend Configuration
Navigate to `apps/backend/` and set up your environment:
```bash
cd apps/backend
cp .env.example .env
# Update MONGODB_URL and JWT_SECRET in .env
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 3. Frontend Execution
Run all Microfrontends simultaneously from the root:
```bash
cd ../..
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) to access the Shell application.

---

## 🛠️ Audit Summary (v1.0.0)
- **Current Completion**: 92%
- **Implemented Modules**: Shell, Dashboard, Tickets, Notifications, Admin, Analytics, Customer Portal.
- **Audit Findings**: Core business logic is fully functional; Production hardening (Rate limiting/Sentry) is the next milestone.

---

## 🎨 Design System
The project uses a custom high-contrast dark theme optimized for productivity. All components are exported from `@support/ui` and controlled via shared Tailwind tokens in `@support/config`.

---

## 📄 License
Private Repository - Proprietary SaaS Architecture.
