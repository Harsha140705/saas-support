# SaaS Support Ticket System - Complete Project Overview

## 1. Project Introduction

### What Is It?
**SaaS Support Ticket System** is a modern, multi-tenant support platform designed to help businesses manage customer support tickets efficiently. It's a full-stack web application that enables support teams to track, prioritize, and resolve customer issues in real-time.

### Why Was It Created?
The project was built to address the need for a scalable, feature-rich customer support solution that:
- **Manages customer inquiries** at scale across multiple organizations (multi-tenant)
- **Provides real-time collaboration** between support agents via WebSockets and notifications
- **Tracks SLAs** (Service Level Agreements) and ensures quality of service
- **Combines analytics** with actionable insights to improve support performance
- **Separates concerns** using Vite Module Federation to allow independent development and deployment of frontend features
- **Ensures security** through JWT-based authentication, role-based access, and isolated tenant data

---

## 2. Architecture Overview

### High-Level System Design

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                            │
│  ┌──────────────┬──────────────┬────────────┬─────────────┐    │
│  │              │              │            │             │    │
│  │  Shell       │  Tickets     │ Dashboard  │ Analytics   │    │
│  │  :3000       │  :3001       │ :3002      │ :3004       │    │
│  │ (Host)       │ (Microfrontend Modules - Vite Federation)    │
│  │              │              │            │             │    │
│  └──────────────┴──────────────┴────────────┴─────────────┘    │
│     Also: Admin (:3005), Notifications (:3003), Portal (:3006) │
└─────────────────────────────────────────────────────────────────┘
                              ↓ (HTTP + WebSocket)
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND API (FastAPI)                       │
│                         Port :8000                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  • REST Endpoints (tickets, users, teams, analytics...)   │  │
│  │  • WebSocket Server (real-time updates, notifications)    │  │
│  │  • JWT Authentication (HS256/RS256)                       │  │
│  │  • Multi-tenant isolation (tenant context in JWT)         │  │
│  │  • Role-based access control (RBAC)                       │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
         ↓              ↓              ↓
    ┌────────┐    ┌──────────┐   ┌──────────┐
    │MongoDB │    │  Redis   │   │ARQ Workers│
    │Database│    │ (Cache & │   │(Background│
    │        │    │ Task Q)  │   │ Jobs)    │
    └────────┘    └──────────┘   └──────────┘
```

### System Components

#### **Frontend Layer** (Vite Module Federation)
- **Shell** (Port 3000): Host application that loads all microfrontends
  - Handles authentication (login/signup)
  - Provides main layout and navigation
  - Routes between different feature modules
  
- **Feature Modules** (Independent Development & Deployment):
  - **Tickets** (3001): Core ticket CRUD, Kanban board, comments
  - **Dashboard** (3002): Agent KPIs, response times, satisfaction metrics
  - **Analytics** (3004): Reporting, metrics visualization, data exports
  - **Admin** (3005): User management, team settings, SLA policies, webhooks
  - **Notifications** (3003): Real-time notification inbox
  - **Customer Portal** (3006): Read-only customer view of their tickets

- **Shared Infrastructure**:
  - Redux store + RTK Query (centralized state & API calls)
  - Custom React hooks (WebSocket, auth)
  - Tailwind CSS design system
  - TypeScript type contracts

#### **Backend API** (FastAPI + Python)
Runs on port 8000 and provides:
- **REST API Endpoints**: CRUD operations for tickets, users, teams, etc.
- **WebSocket Server**: Real-time updates, live notifications, agent availability
- **Authentication**: JWT-based auth with email verification, TOTP MFA
- **Multi-tenancy**: Tenant context bound to JWT, data isolation enforced
- **Background Jobs**: ARQ workers for SLA checks, stale ticket detection, digest emails

#### **Data Layer**
- **MongoDB**: NoSQL database for flexible document storage (users, tickets, comments, events)
- **Redis**: In-memory cache and task queue for ARQ workers
- **Collections**: User, Team, Tenant, Ticket, Comment, TicketEvent, SlaPolicy, Webhook, AuditLog, Notification, etc.

---

## 3. Technology Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI framework |
| **TypeScript** | Type-safe JavaScript |
| **Vite** | Lightning-fast build tool |
| **Vite Module Federation** | Microfrontend architecture |
| **Redux Toolkit + RTK Query** | State management & API calls |
| **Tailwind CSS** | Utility-first styling |
| **Recharts** | Data visualization |
| **pnpm Workspaces** | Monorepo management |

### Backend
| Technology | Purpose |
|------------|---------|
| **FastAPI** | Modern async Python web framework |
| **Python 3.11+** | Core language |
| **Motor** | Async MongoDB driver |
| **Beanie** | MongoDB ODM (Object-Document Mapper) |
| **Pydantic** | Data validation & serialization |
| **PyJWT + bcrypt** | Authentication & password hashing |
| **pyotp** | TOTP MFA support |
| **APScheduler** | Job scheduling |
| **ARQ** | Async Redis Queue for background tasks |
| **Uvicorn** | ASGI application server |

### Infrastructure & Deployment
| Technology | Purpose |
|------------|---------|
| **Docker & Docker Compose** | Containerization |
| **MongoDB 7.0** | Primary database |
| **Redis 7.2** | Cache & task queue |
| **nginx** | Reverse proxy (in production) |

---

## 4. How It Works - User Workflows

### **Customer Support Agent Workflow**

```
1. LOGIN
   ├─ Visit Shell (http://localhost:3000)
   ├─ Email + Password authentication (with optional TOTP MFA)
   └─ JWT issued, user context stored in Redux

2. VIEW DASHBOARD
   ├─ Real-time KPIs: response time, resolution time, satisfaction
   ├─ Team performance metrics
   └─ WebSocket updates as metrics change

3. MANAGE TICKETS
   ├─ Navigate to Tickets module (:3001)
   ├─ View Kanban board: Open → In Progress → Resolved → Closed
   ├─ Create, assign, prioritize tickets
   ├─ Add comments & attachments
   ├─ Accept/resolve tickets
   └─ Real-time notifications for @mentions, ticket updates, SLA breaches

4. ANALYTICS & REPORTING
   ├─ Navigate to Analytics module (:3004)
   ├─ View trends: ticket volume, resolution rate, first-response time
   ├─ Export data for reporting
   └─ Identify improvement areas

5. ADMIN SETTINGS
   ├─ Navigate to Admin module (:3005)
   ├─ Manage team members (invite, roles, permissions)
   ├─ Configure SLA policies (e.g., "P1 response in 1h")
   ├─ Set up webhooks for external integrations
   └─ Audit logs for compliance
```

### **Customer Workflow**

```
1. CREATE TICKET
   ├─ Customer Portal (http://localhost:3006)
   ├─ Fill form: subject, description, attachments
   └─ Ticket created in system

2. TRACK PROGRESS
   ├─ Customer Portal shows only their tickets
   ├─ Real-time status updates
   ├─ Notification when ticket is marked resolved
   └─ Provide feedback/satisfaction rating

3. COMMUNICATE
   ├─ Add comments to ticket
   ├─ Attach screenshots, files
   └─ Receive notifications on agent responses
```

### **Real-Time Communication**

```
WebSocket Flow:
━━━━━━━━━━━━━━
1. User logs in → WebSocket connection established
2. Redux dispatches RTK Query action
3. API response sent → WebSocket broadcasts to all connected users
4. Notification component shows in real-time
5. If ticket is modified → all viewing agents see instant updates
6. If agent is mentioned → notification added to notification inbox
7. SLA breach detected → automatic alert sent to agents
```

---

## 5. Key Features & Functionality

### Authentication & Security
- **Email-based login** with password hashing (bcrypt rounds: 12)
- **Two-Factor Authentication** (TOTP - Time-based One-Time Password)
- **JWT Tokens**: Access (60 min) + Refresh (30 days)
- **Multi-tenancy**: Each organization's data is isolated
- **Tenant context** bound to JWT; cannot be overridden by user
- **Email verification** required before login
- **Production security**: No error details leaked in responses

### Ticket Management
- **CRUD Operations**: Create, read, update, delete tickets
- **Status Workflow**: Open → In Progress → Waiting for Customer → Resolved → Closed
- **Priority Levels**: P1 (Critical), P2 (High), P3 (Normal), P4 (Low)
- **Categorization**: Multiple tags, categories for organization
- **Comments & Discussion**: Threaded comments with @mention support
- **Attachments**: File uploads with size limits (25MB default)
- **Audit Trail**: Immutable event log (TicketEvent) for compliance

### Kanban Board
- **Visual Status Management**: Drag-drop tickets between columns
- **Real-time Sync**: Changes reflected instantly across all agents
- **Filters & Search**: Filter by status, priority, assignee, SLA

### Notifications
- **Real-time Inbox**: RTK Query + WebSocket-powered
- **Types**: Ticket updates, @mentions, SLA breaches, team messages
- **Dismissible**: Mark as read, archive old notifications
- **Rich Notifications**: Context-aware, clickable links to tickets

### Dashboard & Analytics
- **KPI Cards**: 
  - Average response time
  - Average resolution time
  - Customer satisfaction rating
  - Total tickets, resolved count
  
- **Trends**: Charts showing performance over time
- **Reports**: Export data as CSV for business intelligence
- **Agent Metrics**: Individual agent performance comparison
- **Team Metrics**: Departmental overview

### SLA Management
- **Policies**: Define response & resolution times per priority
- **Automated Checks**: APScheduler runs every 60 seconds
- **Escalation**: SLA breach notifications sent to team lead
- **Tracking**: SLA compliance tracked in audit logs

### Admin Features
- **User Management**: Invite, remove, change roles
- **Team Setup**: Create teams, assign members, set permissions
- **Role-Based Access**: Super admin, admin, agent, customer roles
- **Webhook Configuration**: Set up external integrations
- **Audit Logs**: Track all system changes for compliance
- **Settings**: CORS, email, Stripe billing configuration

### Background Workers (ARQ)
- **SLA Checker** (every 60s): Detect breaches, send alerts
- **Stale Ticket Detector** (every 6h): Flag unresponded tickets
- **Digest Emails** (8 AM UTC): Send summary to agents
- **Webhook Dispatcher**: POST events to external systems with retries

---

## 6. Development Workflow

### Repository Structure

```
saas-support/
├── apps/                           # Independent deployable applications
│   ├── shell/                      # Host shell (auth, layout, routing)
│   ├── tickets/                    # Ticket management MFE
│   ├── dashboard/                  # Agent dashboard MFE
│   ├── analytics/                  # Reporting & analytics MFE
│   ├── admin/                      # Admin settings MFE
│   ├── notifications/              # Real-time notifications MFE
│   ├── customer-portal/            # Customer-facing portal
│   └── backend/                    # FastAPI backend + workers
│
├── packages/                       # Shared libraries
│   ├── store/                      # Redux slices + RTK Query APIs
│   ├── ui/                         # Shared React components & design system
│   ├── types/                      # TypeScript type definitions
│   ├── hooks/                      # Custom React hooks (auth, WebSocket)
│   ├── config/                     # Shared configs (ESLint, Tailwind, TS)
│   └── utils/                      # Date, SLA, helper utilities
│
├── pnpm-workspace.yaml             # Monorepo workspace config
├── tsconfig.base.json              # Base TypeScript config
├── docker-compose.yml              # Dev environment
├── docker-compose.prod.yml         # Production deployment
├── package.json                    # Root workspace scripts
└── README.md                       # Project documentation
```

### Development Commands

```bash
# Install all dependencies (monorepo)
pnpm install

# Start development servers (all MFEs + shell)
pnpm dev

# Start individual MFE
pnpm dev:tickets
pnpm dev:dashboard
pnpm dev:admin
pnpm dev:analytics
pnpm dev:notifications
pnpm dev:shell

# Backend development
pnpm dev:backend
# Uvicorn runs with --reload (hot reload on file changes)

# Build for production
pnpm build

# Type checking across workspace
pnpm type-check

# Linting
pnpm lint:fix

# Format code
pnpm format

# Run backend tests
cd apps/backend && python -m pytest

# Infrastructure (MongoDB, Redis, Mongo Express)
docker compose up -d
docker compose down
```

### Development Environment

```yaml
Services:
  MongoDB:
    - Port: 27017
    - Default user: admin / password
    - Database: saas_support
    - Admin UI: http://localhost:8081 (Mongo Express)
    
  Redis:
    - Port: 6379
    - Default (no auth in dev)
    
  ARQ Worker:
    - Subscribes to Redis task queue
    - Runs scheduled jobs
    - Can be scaled horizontally
```

---

## 7. Key Workflows & Data Flow

### **Ticket Creation Flow**

```
Customer Portal (React UI)
    ↓
  [Form Submission]
    ↓
RTK Query mutation → FastAPI POST /api/tickets
    ↓
Backend Validation (Pydantic)
    ↓
MongoDB Insert (Beanie ODM)
    ↓
TicketEvent Created (immutable audit entry)
    ↓
Redis Queue: Notify agents (ARQ job)
    ↓
WebSocket Broadcast → All agent dashboards
    ↓
Redux store updated → UI reflects change
    ↓
Real-time notification to assigned agent
```

### **Ticket Update (Agent Adds Comment)**

```
Tickets MFE (React UI)
    ↓
  [Comment Form]
    ↓
RTK Query mutation → FastAPI POST /api/tickets/{id}/comments
    ↓
Backend adds comment (MongoDB)
    ↓
TicketEvent logged
    ↓
WebSocket broadcast to all viewing agents
    ↓
If mentioned (@name) → notification created
    ↓
Notification system updates in real-time
    ↓
All components subscribed to RTK Query cache revalidate
```

### **SLA Breach Detection**

```
APScheduler Job (every 60 seconds)
    ↓
Query MongoDB: all open tickets with response_time > SLA
    ↓
For each breach:
    ├─ Update ticket.sla_status = "breached"
    ├─ Create AuditLog entry
    └─ Queue notification job
    ↓
ARQ Worker sends WebSocket + email notifications
    ↓
Dashboard real-time update (KPI color changes to red)
    ↓
Agent receives alert
```

### **Authentication & Authorization**

```
Login (Shell MFE)
    ↓
POST /api/auth/login (email, password, TOTP if enabled)
    ↓
Backend validates:
    ├─ User exists?
    ├─ Password correct?
    ├─ Email verified?
    └─ TOTP valid (if enabled)?
    ↓
JWT generated with claims:
    {
      "sub": user_id,
      "tenant_id": tenant_id,
      "roles": ["agent", "admin"],
      "exp": timestamp,
      "iat": timestamp
    }
    ↓
Redux store: auth slice updated
    ↓
RTK Query: default headers include token
    ↓
All subsequent API calls include JWT in Authorization header
    ↓
Backend middleware validates token & tenant context
    ↓
If valid → request proceeds
   If invalid → 401 Unauthorized → redirect to login
```

---

## 8. Deployment & Production Considerations

### Local Development
```bash
docker compose up -d          # Start infrastructure
pnpm install                 # Install all deps
pnpm dev                      # Start all dev servers
# Access: http://localhost:3000 (shell)
```

### Staging/Production Deployment

#### **Docker Compose (Single Server)**
```bash
cp apps/backend/.env.example apps/backend/.env
# Configure: JWT_SECRET_KEY, MongoDB password, CORS_ORIGINS, etc.

docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
# Access: http://localhost (or configured HTTP_PORT)
```

#### **Environment Variables (Production)**
| Variable | Purpose | Example |
|----------|---------|---------|
| `JWT_SECRET_KEY` | Token signing key | `random-64-char-string` |
| `JWT_ALGORITHM` | RS256 (keys) or HS256 (secret) | `RS256` |
| `MONGODB_URL` | Database connection | `mongodb://user:pwd@host/db` |
| `REDIS_URL` | Task queue & cache | `redis://host:6379/0` |
| `CORS_ORIGINS` | Allowed frontend origins | `["https://example.com"]` |
| `FRONTEND_URL` | Used in transactional emails | `https://example.com` |
| `SENDGRID_API_KEY` | Email service (optional) | `SG.xxx` |
| `STRIPE_*` | Billing integration (optional) | `sk_live_xxx` |
| `AWS_ACCESS_KEY_ID` | S3 for attachments (optional) | `AKIA...` |

#### **Module Federation in Production**

Option 1: **CDN-hosted remotes**
- Build all MFEs independently
- Upload `remoteEntry.js` + assets to CDN
- Shell loads remotes from CDN URLs
- Scalable but requires CDN infrastructure

Option 2: **Same-origin path-based routing**
- All MFE builds copied to shell
- Serve all from same origin
- On path `/client-portal`, load portal MFE
- Simpler but less flexible

#### **Database Backups**
```bash
# MongoDB backup
docker exec saas-support-mongodb mongodump -u admin -p password --authenticationDatabase admin -o /backup

# Redis snapshot (automatic with Docker volume)
```

#### **Security Checklist**
- ✅ JWT SECRET_KEY is strong (32+ chars, cryptographically random)
- ✅ CORS_ORIGINS limited to trusted domains
- ✅ MongoDB credentials strong, not in version control
- ✅ Production logs do not expose sensitive data
- ✅ Email verification required for all users
- ✅ HTTPS enabled (nginx with SSL certificates)
- ✅ WebSocket traffic is also HTTPS (WSS)
- ✅ Rate limiting on auth endpoints
- ✅ Audit logs enabled for compliance

---

## 9. Why This Architecture?

### **Vite Module Federation**
- **Independent Development**: Teams can work on different MFEs simultaneously
- **Independent Deployment**: Deploy just the tickets MFE without redeploying everything
- **Lazy Loading**: Modules loaded on-demand, faster initial page load
- **Version Flexibility**: Each MFE can use different library versions (with caution)

### **Monorepo (pnpm)**
- **Shared Code**: Packages are symlinked locally, no duplicated types/utils
- **Single Dependency Tree**: Cleaner package.json, disk space savings
- **Workspace Scripts**: Run `pnpm dev` from root, all MFEs start
- **Type Safety**: TypeScript across entire codebase

### **FastAPI Backend**
- **Async-first**: Handles WebSocket & high concurrency natively
- **Modern Python**: Type hints, async/await, performance
- **Automatic API Docs**: Swagger UI at `/api/docs`
- **Validation**: Pydantic ensures data integrity

### **MongoDB + Beanie**
- **Flexible Schema**: Easy to evolve data model
- **Document-oriented**: Natural fit for tickets with embedded comments
- **Indexes**: APScheduler queries optimized with compound indexes
- **Beanie ODM**: Type-safe, Pydantic integration

### **Redis + ARQ**
- **Task Queue**: Background jobs don't block HTTP handlers
- **Pub/Sub**: Efficient broadcasting for WebSocket updates
- **Caching**: Future optimization for frequently accessed data
- **Scaling**: ARQ workers can be run on separate machines

---

## 10. Key Security Features

| Feature | Implementation |
|---------|-----------------|
| **Multi-tenancy** | JWT carries `tenant_id`, backend enforces isolation |
| **Authentication** | Email + password, optional TOTP MFA |
| **Authorization** | Role-based (super-admin, admin, agent, customer) |
| **Password Security** | bcrypt with 12 rounds |
| **Token Security** | JWT with HS256 or RS256, short expiry (60 min) |
| **Email Verification** | Required before login, prevents spam |
| **Audit Logging** | Immutable TicketEvent + AuditLog for compliance |
| **Data Isolation** | Tenant context enforced at database layer |
| **Error Handling** | Production errors don't leak details |
| **HTTPS/WSS** | Required in production for all traffic |

---

## 11. Scalability Considerations

### **Horizontal Scaling**
- **Frontend**: Serve MFE assets via CDN or separate origins
- **Backend**: Run multiple Uvicorn instances behind load balancer
- **Workers**: Scale ARQ workers independently
- **Database**: MongoDB sharding for very large deployments
- **Cache**: Redis Cluster for multi-node redundancy

### **Performance Optimizations**
- **Code Splitting**: Vite automatically splits per MFE
- **Lazy Loading**: React.lazy() for route-based code splitting
- **Caching**: RTK Query automatic cache management
- **Database Indexes**: Compound indexes on frequently queried fields
- **WebSocket**: Only authenticated users maintain connections
- **CDN**: Static assets (MFE remotes) served globally

---

## 12. Testing Strategy

### **Backend Testing**
```bash
cd apps/backend
python -m pytest           # Run all tests
python -m pytest -v       # Verbose output
python -m pytest --cov    # Coverage report
```

**Test Types**:
- **Unit Tests**: Database models, services
- **Integration Tests**: API endpoints with test MongoDB/Redis
- **Fixture Setup**: conftest.py provides test database, client, auth token

### **Frontend Testing** (Future)
- **Unit Tests**: Component logic with Vitest
- **Integration Tests**: RTK Query with mock API
- **E2E Tests**: Playwright for critical user flows

---

## 13. Conclusion

**SaaS Support Ticket System** is a production-ready support platform that combines:
- 🎯 **Modern frontend** with Vite Module Federation for scalability
- 🔧 **Robust backend** with FastAPI for performance & type safety
- 🏗️ **Monorepo structure** for code reusability & maintainability
- 🔐 **Enterprise security** with multi-tenancy & role-based access
- 📊 **Real-time features** via WebSockets for live collaboration
- 📈 **Analytics & reporting** for business intelligence
- 🎨 **Responsive UI** with Tailwind CSS for all devices

It serves as a excellent reference for building scalable SaaS applications in modern web development.
