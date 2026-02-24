# Ticketify — Shared Context for Claude Sessions

> **Last updated:** 2026-02-24
> **Branch:** `develop` (main branch: `main`)
> **Purpose:** Pass this file to any new Claude Code session so it understands the full project state.

---

## 1. What is Ticketify?

A Brazilian online ticket sales platform (all UI text in **pt-BR**) with a separated frontend/backend architecture:

| Layer | Stack | Port | Directory |
|-------|-------|------|-----------|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 | 3000 | `/frontend/` |
| Backend | Go 1.25, Gin framework, raw SQL (pgx) | 8080 | `/backend/` |
| Database | PostgreSQL 16 | 5433 (host) → 5432 (container) | Docker |
| Cache | Redis 7 | 6379 | Docker |
| Payments | MercadoPago (Go SDK) | — | Integrated in backend |

---

## 2. Commit History (full)

```
f7c12aa feat: enrich orders with event context, add filters, past events toggle, and fix landing page buttons
23acc5d feat: implement phases 5-10 with full platform features
f69a7ab refactor: rename order status APPROVED to CONFIRMED and add ticket expiry state
9e4c91b add implementation report with all features and future roadmap
bcc5ec7 implement full platform: events, orders, payments, fraud, dashboards, admin, and API docs
40b20e9 implement auth system with anti-fraud foundation in Go backend
9045d51 Empty Commit
6afc52d add Docker PostgreSQL setup, CLAUDE.md, and lib modules
2a051df UX basic structure
ace2830 downgrade to prisma 6
b34c765 Initial commit from Create Next App
```

---

## 3. Uncommitted Changes (as of 2026-02-24)

~980 lines added across 35 files. Key changes not yet committed:

**Backend:**
- `handler/auth.go` — Added email verification, forgot/reset password, profile update, change password, 2FA endpoints (+278 lines)
- `handler/payment.go` — Reworked MercadoPago webhook and preference creation (+75 lines)
- `handler/admin.go` — Added audit logs, alert management endpoints (+71 lines)
- `service/payment_service.go` — Refactored payment preference and webhook processing
- `service/payment_poller.go` — Enhanced payment polling with retry logic
- `service/order_service.go` — Improved order creation and cancellation
- `repository/postgres/user.go` — Added UpdateProfile, ChangePassword queries
- `repository/postgres/order.go` — Added filtering and enrichment queries
- `repository/postgres/ticket.go` — Added transfer and validation queries
- `domain/user/repository.go` — Added new repository interface methods
- `domain/order/repository.go` — Extended order repo interface
- `domain/ticket/repository.go` — Extended ticket repo interface
- `testutil/mocks.go` — Added new mock implementations (+35 lines)
- `cmd/server/main.go` — Wired new routes and services

**Frontend:**
- `src/app/profile/page.tsx` — Full profile page with edit, password change, 2FA (+178 lines)
- `src/app/orders/[id]/page.tsx` — Reworked order detail page
- `src/lib/api-client.ts` — Added new API methods for auth, profile, 2FA (+51 lines)
- `src/contexts/AuthContext.tsx` — Extended auth context
- `src/components/forms/LoginForm.tsx` — Minor fix
- `src/app/payment/success/page.tsx` — Minor fix

**New untracked files:**
- `.env.example`, `.github/` (workflows), `Dockerfile`, `docker-compose.yml`
- `src/app/(auth)/forgot-password/`, `reset-password/`, `verify-email/` pages
- `backend/.env.example`, `backend/Dockerfile`
- Migration 000016 (missing indexes)

---

## 4. All Implemented Features (Phases 1–10)

### Auth & Security
- Register / Login / Logout with JWT (HS256, 24h expiry, Redis blacklist)
- Email verification, forgot/reset password
- 2FA setup/verify/disable/validate
- Profile update, password change
- Device fingerprinting (`@fingerprintjs/fingerprintjs`)
- Rate limiting (sliding window via Redis): 60/min global, 10/min auth, 30/min per user

### Fraud Detection
- Registration scoring: IP velocity (>5/hr = block, >3 = +50), disposable email (+40)
- Login scoring: failed attempts (>20/hr = block, >10 = +60, >5 = +30)
- Purchase scoring: trust score, IP velocity, bulk buying, account age
- Fraud logs stored in DB with risk_level and score

### Events
- CRUD with soft delete (`is_active = false`)
- Categories (enum), city/state, image upload, available_tickets tracking
- Multiple ticket types per event
- Full-text search, filtering by category/city/search/date
- Past events toggle
- Waitlist with notifications when spots open

### Orders & Payments
- Order creation with quantity (1-4), fraud scoring at purchase
- MercadoPago integration: preference creation, webhook processing, payment polling
- Order statuses: PENDING → CONFIRMED / CANCELLED / EXPIRED
- Tickets generated ONLY after webhook confirms APPROVED payment
- Webhook retry mechanism for failures

### Tickets
- Unique 32-hex code per ticket
- QR code display (qrcode.react)
- PDF generation and download
- Ticket transfer between users
- Ticket validation at event (organizer/admin)

### Dashboards
- **Organizer:** event stats, attendee list, revenue summary, live sales (SSE)
- **Admin:** platform stats, user management (block/unblock), fraud logs, all orders, alert management, audit logs, system health

### Infrastructure
- Docker Compose (PostgreSQL, Redis, API, Frontend)
- File uploads (local or S3)
- SMTP email service
- Alert system (fraud score, chargeback, mass registration triggers)
- Audit logging middleware for admin actions
- OWASP security headers

---

## 5. Project Structure

### Frontend (`frontend/src/`)
```
frontend/src/
├── app/
│   ├── (auth)/login/page.tsx          # Login
│   ├── (auth)/register/page.tsx       # Register
│   ├── (auth)/forgot-password/        # Password recovery
│   ├── (auth)/reset-password/         # Reset password
│   ├── (auth)/verify-email/           # Email verification
│   ├── events/page.tsx                # Browse events
│   ├── events/create/page.tsx         # Create event (ORGANIZER)
│   ├── events/[id]/page.tsx           # Event detail
│   ├── events/[id]/checkout/page.tsx  # Checkout
│   ├── orders/page.tsx                # User orders
│   ├── orders/[id]/page.tsx           # Order detail
│   ├── tickets/[id]/page.tsx          # Ticket with QR
│   ├── payment/success|failure|pending/page.tsx  # Payment callbacks
│   ├── dashboard/page.tsx             # Organizer dashboard
│   ├── dashboard/events/[id]/page.tsx # Event stats
│   ├── admin/page.tsx                 # Admin dashboard
│   ├── admin/users|orders|fraud|alerts|audit|health/  # Admin sections
│   ├── profile/page.tsx               # Profile management
│   ├── layout.tsx                     # Root layout
│   └── page.tsx                       # Landing page
├── components/
│   ├── ui/Button.tsx, Card.tsx, Input.tsx
│   ├── layout/Navbar.tsx, Footer.tsx
│   ├── events/EventCard.tsx, EventFilters.tsx, EventPreview.tsx
│   ├── forms/LoginForm.tsx, RegisterForm.tsx, EventForm.tsx
│   └── dashboard/LiveSales.tsx
├── contexts/AuthContext.tsx            # Auth state management
├── hooks/useFingerprint.ts            # Device fingerprint
└── lib/
    ├── api-client.ts                  # Typed HTTP client (all API calls)
    ├── fingerprint.ts                 # FingerprintJS setup
    └── utils.ts                       # CPF/email/password validation
```

### Backend (`backend/`)
```
backend/

├── cmd/server/main.go                 # Entry point, Gin router, CORS, all route wiring
├── internal/
│   ├── config/config.go               # Env loading
│   ├── domain/                        # Models + repository interfaces
│   │   ├── user/    (model.go, repository.go, cpf.go)
│   │   ├── event/   (model.go, repository.go)
│   │   ├── order/   (model.go, repository.go)
│   │   ├── ticket/  (model.go, repository.go)
│   │   ├── tickettype/ (model.go, repository.go)
│   │   ├── transfer/   (model.go, repository.go)
│   │   └── device/     (model.go, repository.go)
│   ├── handler/                       # HTTP handlers (12 files)
│   │   ├── auth.go, event.go, order.go, ticket.go
│   │   ├── payment.go, admin.go, dashboard.go
│   │   ├── alert.go, upload.go, waitlist.go, sse.go
│   │   └── *_test.go
│   ├── service/                       # Business logic (11 files)
│   │   ├── order_service.go, payment_service.go, payment_poller.go
│   │   ├── alert_service.go, email_service.go, upload_service.go
│   │   ├── waitlist_service.go, transfer_service.go
│   │   ├── pdf_service.go, sales_hub.go, webhook_retry.go
│   ├── middleware/                     # Auth, rate-limit, request-id, security, audit
│   ├── fraud/                         # auth_scorer.go, purchase_scorer.go, velocity_checker.go
│   ├── repository/
│   │   ├── postgres/ (db.go, user.go, event.go, order.go, ticket.go, device.go, ticket_type.go, transfer.go)
│   │   └── redis/ (client.go, rate_limiter.go)
│   └── testutil/mocks.go             # Mock implementations
├── migrations/                        # 16 SQL migrations (up/down)
├── docs/                              # Swagger generated docs
├── go.mod / go.sum
├── Dockerfile
└── .env.example
```

---

## 6. API Endpoints Summary

### Public
```
POST /v1/auth/register                 POST /v1/auth/login
GET  /v1/events                        GET  /v1/events/:id
GET  /v1/events/:id/ticket-types       GET  /v1/events/:id/waitlist/count
POST /v1/payments/webhook              GET  /health
```

### Authenticated (Bearer JWT)
```
POST /v1/auth/logout|refresh
POST /v1/auth/2fa/setup|verify|disable|validate
GET  /v1/auth/verify-email             POST /v1/auth/verify-email/send
POST /v1/auth/forgot-password|reset-password
PUT  /v1/auth/profile                  POST /v1/auth/change-password

POST /v1/orders                        GET  /v1/orders/me
GET  /v1/orders/:id                    GET  /v1/orders/:id/status
POST /v1/orders/:id/cancel

GET  /v1/tickets/me                    GET  /v1/tickets/:id
GET  /v1/tickets/:id/pdf               POST /v1/tickets/:id/transfer
POST /v1/payments/preference/:orderId

POST   /v1/events/:id/waitlist         DELETE /v1/events/:id/waitlist
GET    /v1/events/:id/waitlist/position
```

### Organizer/Admin
```
POST /v1/events                        PUT  /v1/events/:id
DELETE /v1/events/:id                  POST /v1/events/:id/ticket-types
PUT  /v1/events/:id/ticket-types/:typeId
DELETE /v1/events/:id/ticket-types/:typeId
POST /v1/uploads/image
GET  /v1/dashboard/events              GET  /v1/dashboard/events/:id/stats
GET  /v1/dashboard/events/:id/attendees
GET  /v1/dashboard/events/:id/live     GET  /v1/dashboard/revenue
POST /v1/tickets/:id/validate
```

### Admin Only
```
GET  /v1/admin/users                   GET  /v1/admin/users/:id
POST /v1/admin/users/:id/block|unblock
GET  /v1/admin/fraud-logs              GET  /v1/admin/stats
GET  /v1/admin/orders                  GET  /v1/admin/alerts
POST /v1/admin/alerts/:id/acknowledge  GET  /v1/admin/alerts/count
GET  /v1/admin/audit-logs
```

---

## 7. Database Schema (16 migrations)

| Migration | Description |
|-----------|-------------|
| 000001 | Core tables: users, events, orders, tickets, fraud_logs, login_attempts + enums |
| 000002 | Add name, password_hash, cpf, role, failed_login_attempts to users |
| 000003 | Add password_changed_at to users |
| 000004 | Enhance events: organizer_id, category, image_url, city, state, available_tickets |
| 000005 | Add quantity to orders |
| 000006 | Device fingerprints table |
| 000007 | Alerts table |
| 000008 | Rename order status APPROVED → CONFIRMED |
| 000009 | Ticket types support |
| 000010 | Ticket transfers |
| 000011 | Order payment tracking |
| 000012 | Waitlist and notifications |
| 000013 | Full-text search |
| 000014 | Audit logging |
| 000015 | Two-factor authentication |
| 000016 | Performance indexes |

**Key tables:** users, events, orders, tickets, fraud_logs, login_attempts, device_fingerprints, alerts, ticket_types, ticket_transfers, waitlist_entries, notifications, audit_logs

**All PKs are UUIDs.** Order statuses: `PENDING → CONFIRMED / CANCELLED / EXPIRED`.

---

## 8. Dev Commands

```bash
# Frontend (frontend/)
cd frontend
npm run dev          # Start Next.js dev server (port 3000)
npm run build        # Production build
npm run lint         # ESLint

# Backend (backend/)
cd backend
air                  # Start Go dev server with hot reload (port 8080)
go run ./cmd/server  # Start Go server directly
go build ./cmd/server

# Infrastructure
docker-compose up -d   # Start PostgreSQL + Redis
docker-compose down    # Stop
migrate -path migrations -database "$DATABASE_URL" up    # Run migrations
migrate -path migrations -database "$DATABASE_URL" down  # Rollback

# Dev script (root)
./dev.sh start|stop|status|test|build|migrate|backend|frontend|db|restart
```

---

## 9. Environment Variables

**Frontend** (`frontend/.env.local`):
```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

**Backend** (`backend/.env`):
```
ENV=development
PORT=8080
FRONTEND_URL=http://localhost:3000
DATABASE_URL=postgres://postgres:postgres@localhost:5433/ticketify_dev?sslmode=disable
REDIS_URL=redis://localhost:6379
JWT_SECRET=<secret>
BCRYPT_COST=12
MERCADOPAGO_ACCESS_TOKEN=<token>
MERCADOPAGO_WEBHOOK_SECRET=<secret>
SMTP_HOST=  SMTP_PORT=587  SMTP_USERNAME=  SMTP_PASSWORD=
SMTP_FROM=noreply@ticketify.com.br
UPLOAD_PROVIDER=local
UPLOAD_LOCAL_PATH=./uploads
```

---

## 10. Critical Gotchas & Patterns

1. **PostgreSQL port is 5433** on host (Docker maps 5432→5433)
2. **Redis URL needs `redis://` prefix** for go-redis ParseURL
3. **CORS:** `X-Device-Fingerprint` header MUST be in AllowHeaders (was missing, caused login failures)
4. **Next.js 16:** `useSearchParams()` requires wrapping in `<Suspense>` boundary
5. **AuthHandler constructor** takes 5 params: `(userRepo, fraudScorer, jwtSecret, bcryptCost, rdb)`
6. **Event delete is soft delete** (`is_active = false`)
7. **Order quantity:** bound to min=1, max=4
8. **Tickets are generated ONLY after** MercadoPago webhook confirms APPROVED status
9. **AlertService + EmailService** exist but assigned to `_` in main.go (not fully wired)
10. **Swag v1 docs.go** may have `LeftDelim`/`RightDelim` fields not in installed swag lib — must remove
11. **Event category SQL** requires `::event_category` cast
12. **fraud.AuthScorer.RecordFraudLog** has nil check for pool (safe for tests with nil pool)
13. **All user-facing text must be pt-BR**
14. **Frontend path alias:** `@/*` → `./src/*`

---

## 11. Key File Locations (Quick Reference)

| What | Path |
|------|------|
| API client (all HTTP calls) | `frontend/src/lib/api-client.ts` |
| Auth context | `frontend/src/contexts/AuthContext.tsx` |
| Frontend utils | `frontend/src/lib/utils.ts` |
| Main Go router | `backend/cmd/server/main.go` |
| Go config | `backend/internal/config/config.go` |
| Auth handler | `backend/internal/handler/auth.go` |
| Order service | `backend/internal/service/order_service.go` |
| Payment service | `backend/internal/service/payment_service.go` |
| Fraud scoring | `backend/internal/fraud/auth_scorer.go` |
| Mocks | `backend/internal/testutil/mocks.go` |
| Migrations | `backend/migrations/` |
| Docker Compose | `docker-compose.yml` |

---

## 12. Agent Context Docs

Detailed agent guidance files exist in `docs/agent-context/`:
- `fullstack.md` — Cross-cutting tasks, new entities end-to-end
- `frontend.md` — Pages, components, styling, API client patterns
- `backend.md` — Handlers, middleware, services, Go conventions
- `database.md` — Migrations, schema, queries, indexes

**Always read the relevant context file before starting a task.**

---

## 13. How to Use This File

1. Start a new Claude Code session in this project
2. Tell Claude: "Read SHARED-CONTEXT.md to understand the project"
3. Or paste relevant sections directly into your prompt
4. After making changes, **update this file** with what you did (section 3 and any affected sections)

**Convention:** After each work session, add a brief entry to section 3 describing what changed and update the date at the top.
