# SaaS Support Ticket System 🚀

A high-performance, multi-tenant Microfrontend (MFE) and Microservices platform designed for enterprise-grade customer support. This project leverages a modern stack focused on scalability, real-time observability, and developer productivity.

---

## 🏗️ Architecture Overview

The system follows a **Microfrontend (MFE)** architecture using Vite Module Federation, allowing independent teams to develop, test, and deploy modules without affecting the entire system.

### Core Stack
- **Frontend**: React 18, TypeScript, Vite (Module Federation), Redux Toolkit (RTK Query), Tailwind CSS.
- **Backend**: FastAPI (Python 3.11+), MongoDB (Beanie ODM), Redis, ARQ Workers.
- **Infrastructure**: PNPM Workspaces, Docker Compose, WebSocket real-time engine.

### System Diagram
```mermaid
graph TD
    User((User)) --> Shell[Shell Application :3000]
    Shell --> Tickets[Tickets MFE :3001]
    Shell --> Dashboard[Dashboard MFE :3002]
    Shell --> Notifications[Notifications MFE :3003]
    Shell --> Analytics[Analytics MFE :3004]
    Shell --> Admin[Admin MFE :3005]
    Shell --> Portal[Customer Portal :3006]
    
    Shell & Tickets & Dashboard & Admin & Portal --> API[FastAPI Backend :8000]
    API --> Mongo[(MongoDB)]
    API --> Redis[(Redis)]
    API --> Workers[ARQ Workers]
```

---

## 📁 Project Structure

### `apps/`
- **`shell/`**: The host application. Manages authentication, layout, global routing, and mounting MFEs.
- **`dashboard/`**: Agent landing page with real-time KPIs and priority feeds.
- **`tickets/`**: Core ticket management. Kanban boards, conversation threads, and SLA tracking.
- **`analytics/`**: Data visualization suite utilizing D3.js and Recharts.
- **`admin/`**: Control plane for RBAC, Team management, SLA Policies, and Webhooks.
- **`notifications/`**: Real-time event bus and UI drawer for instant updates.
- **`customer-portal/`**: Client-facing interface for ticket submission and tracking.
- **`backend/`**: FastAPI microservice providing JSON APIs and WebSocket connections.

### `packages/`
- **`ui/`**: Centralized Design System (Buttons, Tables, Modals, Forms) using a high-contrast theme.
- **`store/`**: Shared Redux stores, API client definitions (RTK Query), and state slices.
- **`hooks/`**: Shared React hooks for authentication, WebSockets, and UI interactions.
- **`types/`**: Single source of truth for TypeScript interfaces across the monorepo.
- **`config/`**: Shared configuration for Tailwind, ESLint, Prettier, and Vite.
- **`utils/`**: Common helper functions including SLA calculators and date formatters.

---

## ✨ Key Features

- **Multi-Tenant Isolation**: Header-based `X-Tenant-ID` routing ensures strict data separation.
- **Real-Time Presence**: WebSockets track teammate activity and prevent duplicate ticket responses.
- **SLA Rule Engine**: Dynamic timers based on business hours with automated escalation warnings.
- **Interactive Kanban**: Drag-and-drop lifecycle management for support workflows.
- **Advanced Analytics**: Exportable CSV reports and 9+ interactive data visualizations.
- **Webhook Integration**: Outbound webhooks with HMAC signing for third-party integrations.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20.0.0` or higher
- **PNPM**: `v9.0.0` or higher
- **Python**: `v3.11` or higher
- **Docker & Docker Compose**: For local infrastructure

### 1. Initial Setup
Clone the repository and install dependencies:
```bash
git clone https://github.com/your-username/saas-support.git
cd saas-support
pnpm install
```

### 2. Environment Configuration
Copy environment templates and update values:

**Backend (`apps/backend/.env`):**
```bash
cd apps/backend
cp .env.example .env
# Update MONGODB_URL, JWT_SECRET_KEY, and REDIS_URL
```

**Shell (`apps/shell/.env`):**
```bash
cd ../shell
cp .env.example .env
# Points to Backend and MFE Remote URLs
```

### 3. Local Infrastructure
Spin up MongoDB and Redis using Docker:
```bash
# From root
docker-compose up -d
```

### 4. Running the Project

| Command | Action |
| :--- | :--- |
| `pnpm dev` | Run all MFEs and the Shell (Ports 3000-3006) |
| `pnpm dev:backend` | Run the FastAPI Backend (Port 8000) |
| `pnpm build` | Build all packages and applications |
| `pnpm lint` | Run ESLint across the entire monorepo |
| `pnpm type-check` | Run TypeScript validation |
| `pnpm format` | Format code using Prettier |

---

## 🛠️ Development Workflow

1. **Shared Changes**: If you modify code in `packages/`, run `pnpm build:packages` to ensure apps see the latest changes (or use Vite's HMR for specific packages).
2. **New Components**: Add new UI components to `packages/ui` to maintain design consistency.
3. **API Updates**: Update `packages/store/api` to reflect backend changes; this ensures type safety across all MFEs.

---

## 📄 License

Proprietary SaaS Architecture. All Rights Reserved.
