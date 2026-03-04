# Ticketify — Full-Stack Agent Context

> Brazilian online ticket sales platform (pt-BR locale). Separated frontend/backend architecture.

---

## Architecture Overview

- **Frontend (`/frontend/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 — port 3000
- **Backend (`/backend/`):** Go (Gin), PostgreSQL 16 (raw SQL via pgx), Redis 7 — port 8080
- **Payments:** MercadoPago SDK
- **Auth:** JWT (HS256, 24h expiry)
- **Docker:** PostgreSQL on host port **5433**, Redis on 6379

---

## Frontend

### Structure

```
frontend/src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (AuthProvider, Navbar, Footer)
│   ├── page.tsx                  # Landing page
│   ├── (auth)/login|register     # Auth pages
│   ├── events/                   # Browse, detail, checkout, create
│   ├── orders/                   # User orders list + detail
│   ├── tickets/[id]              # Ticket detail
│   ├── payment/success|failure|pending  # MercadoPago callbacks
│   ├── profile/                  # User profile
│   ├── dashboard/                # Organizer dashboard + event stats
│   ├── become-organizer/          # Organizer application form (BUYER)
│   └── admin/                    # Admin: users, orders, fraud, alerts, organizer applications
├── components/
│   ├── ui/        Button, Card, Input
│   ├── layout/    Navbar, Footer
│   ├── events/    EventCard, EventFilters
│   └── forms/     LoginForm, RegisterForm, EventForm
├── contexts/AuthContext.tsx       # Auth state (user, token, login, logout)
├── hooks/useFingerprint.ts        # Device fingerprint hook
└── lib/
    ├── api-client.ts              # Typed HTTP client for all API calls
    ├── fingerprint.ts             # FingerprintJS integration
    └── utils.ts                   # CPF/email/password validation
```

### Path Alias

`@/*` maps to `./src/*` (tsconfig.json)

### API Client (`src/lib/api-client.ts`)

- Base URL from `NEXT_PUBLIC_API_URL` (default `http://localhost:8080`)
- Auto-attaches `Authorization: Bearer <token>` from localStorage
- Auto-attaches `X-Device-Fingerprint` from sessionStorage
- On 401: clears auth, redirects to `/login`
- Namespaced: `api.auth.*`, `api.events.*`, `api.orders.*`, `api.tickets.*`, `api.payments.*`, `api.organizerApplications.*`, `api.dashboard.*`, `api.admin.*`

### TypeScript Types (api-client.ts)

- `User`: id, name, email, cpf, role, trust_score, is_blocked, created_at
- `Event`: id, name, description, venue, city, state, category, event_date, total_tickets, available_tickets, price, image_url?, is_active, organizer_id
- `Order`: id, event_id, user_id, quantity, amount, status, created_at, event?
- `Ticket`: id, order_id, event_id, user_id, code, is_used, used_at?, created_at, event?
- `AdminStats`: total_users, total_events, total_orders, total_tickets, total_revenue
- `AdminUser`: id, name, email, role, trust_score, is_blocked, fraud_flags, created_at
- `FraudLog`: id, order_id?, user_id?, risk_level, score, reason, blocked, created_at, user_name?, user_email?, order_status?, order_amount?
- `Alert`: id, type, severity, title, message, metadata, acknowledged, created_at
- `OrganizerApplication`: id, user_id, phone, description, social_media_url?, website_url?, city, state, categories[], status, rejection_reason?, reviewed_by?, reviewed_at?, created_at, updated_at, user_name?, user_email?
- `AdminOrder`: id, user_id, event_id, quantity, amount, status, fraud_score, is_high_risk, created_at

### Auth Storage

- JWT → `localStorage` as `token`
- User object → `localStorage` as `user`
- Device fingerprint → `sessionStorage` as `device_fp`
- Login redirect by role: ORGANIZER → `/dashboard`, ADMIN → `/admin`, BUYER → `/events`

### Pages

| Route | Auth | Role | Purpose |
|---|---|---|---|
| `/` | No | — | Landing page |
| `/login`, `/register` | No | — | Auth forms |
| `/events` | No | — | Browse (filters, pagination) |
| `/events/:id` | No | — | Event detail |
| `/events/:id/checkout` | Yes | — | Checkout |
| `/events/create` | Yes | ORGANIZER | Create event |
| `/orders`, `/orders/:id` | Yes | — | User orders |
| `/tickets/:id` | Yes | — | Ticket detail |
| `/payment/success\|failure\|pending` | No | — | MercadoPago callbacks |
| `/profile` | Yes | — | User profile |
| `/dashboard` | Yes | ORGANIZER | Overview + revenue |
| `/dashboard/events/:id` | Yes | ORGANIZER | Event stats + attendees |
| `/admin` | Yes | ADMIN | Platform stats |
| `/admin/users`, `/admin/users/:id` | Yes | ADMIN | User management |
| `/admin/orders` | Yes | ADMIN | All orders + fraud |
| `/admin/fraud` | Yes | ADMIN | Fraud logs |
| `/admin/organizer-applications` | Yes | ADMIN | Review organizer applications |
| `/admin/alerts` | Yes | ADMIN | Alerts |
| `/become-organizer` | Yes | BUYER | Submit organizer application |

### Frontend Dependencies

- next 16.1.6, react 19.2.3, tailwindcss ^4
- @fingerprintjs/fingerprintjs ^5.0.1
- date-fns ^4.1.0
- vitest ^4.0.18, @testing-library/react ^16.3.2, msw ^2.12.10

---

## Backend

### Structure

```
backend/
├── cmd/server/main.go              # Entry point, router, CORS, DI
├── internal/
│   ├── config/config.go            # Config struct + Load()
│   ├── domain/
│   │   ├── user/    model.go, repository.go, cpf.go
│   │   ├── event/   model.go, repository.go
│   │   ├── order/   model.go, repository.go
│   │   ├── ticket/      model.go, repository.go
│   │   ├── application/ model.go, repository.go  # Organizer applications
│   │   └── device/      model.go, repository.go
│   ├── handler/
│   │   ├── auth.go       Register, Login, Logout, Refresh
│   │   ├── event.go      CRUD + ListMyEvents
│   │   ├── order.go      Create, ListMy, Get, Cancel
│   │   ├── ticket.go     ListMy, Get, Validate
│   │   ├── payment.go    CreatePreference, Webhook
│   │   ├── admin.go         Users, FraudLogs, Stats, Orders
│   │   ├── application.go  Submit, GetMy, List, Approve, Reject (organizer applications)
│   │   ├── dashboard.go    EventStats, Attendees, Revenue
│   │   └── alert.go        List, Acknowledge, Count
│   ├── middleware/
│   │   ├── auth.go              AuthRequired, RoleRequired, BlacklistToken
│   │   ├── rate_limit.go        RateLimit (IP), RateLimitByUser
│   │   ├── request_id.go       X-Request-ID
│   │   └── security_headers.go  OWASP headers
│   ├── fraud/
│   │   ├── auth_scorer.go       Registration + login scoring
│   │   ├── purchase_scorer.go   Purchase-time scoring
│   │   ├── fraud_service.go     Shared service
│   │   └── velocity_checker.go  Velocity helpers
│   ├── payment/mercadopago.go   MercadoPago SDK wrapper
│   ├── service/
│   │   ├── order_service.go     CreateOrder, GenerateTickets, CancelOrder
│   │   ├── payment_service.go   CreatePreference, ProcessWebhook
│   │   ├── alert_service.go     Alert triggers (not fully wired)
│   │   └── email_service.go     SMTP (not fully wired)
│   ├── repository/
│   │   ├── postgres/  db.go, user.go, event.go, order.go, ticket.go, device.go, application.go
│   │   └── redis/     client.go, rate_limiter.go
│   └── testutil/mocks.go        MockUserRepo
├── migrations/                   17 SQL migration files (golang-migrate)
└── docs/                         Swagger auto-generated
```

### Domain Models

**User:** id (UUID), name, email (unique), password_hash, cpf (unique, 11 digits), role (BUYER|ORGANIZER|ADMIN), trust_score (0-100, default 50), fraud_flags, is_blocked, failed_login_attempts, locked_until, registration_ip, last_login_ip

**Event:** id, organizer_id (FK users), name, description, venue, city, state (2-char), category (enum), event_date, total_tickets, available_tickets, price, image_url, is_active

**Order:** id, user_id, event_id, quantity (1-4), amount, currency (BRL), status (enum), mercadopago_id, fraud_score, is_high_risk, buyer_ip, buyer_fingerprint

**Ticket:** id, order_id, event_id, user_id, code (32-hex unique), is_used, used_at

**OrganizerApplication:** id, user_id (FK users, unique), phone, description, social_media_url?, website_url?, city, state (2-char), categories (TEXT[]), status (PENDING|APPROVED|REJECTED), rejection_reason?, reviewed_by (FK users)?, reviewed_at?

### API Endpoints (all under `/v1/`)

**Public:**
- `POST /auth/register` (10/min) — `{ name, email, cpf, password }`
- `POST /auth/login` (10/min) — `{ email, password }` → `{ token, user }`
- `GET /events` — paginated, filterable (category, city, search)
- `GET /events/:id`
- `POST /payments/webhook` — MercadoPago callback

**Authenticated:**
- `POST /auth/logout`, `POST /auth/refresh`
- `POST /orders` — `{ event_id, quantity }`
- `GET /orders/me`, `GET /orders/:id`, `POST /orders/:id/cancel`
- `GET /tickets/me`, `GET /tickets/:id`
- `POST /payments/preference/:orderId`
- `POST /organizer-applications` — submit organizer application
- `GET /organizer-applications/me` — check own application status

**Organizer (ORGANIZER|ADMIN):**
- `POST /events`, `PUT /events/:id`, `DELETE /events/:id` (soft delete)
- `GET /dashboard/events`, `GET /dashboard/events/:id/stats`, `GET /dashboard/events/:id/attendees`, `GET /dashboard/revenue`
- `POST /tickets/:id/validate`

**Admin (ADMIN):**
- `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users/:id/block|unblock`
- `GET /admin/fraud-logs`, `GET /admin/stats`, `GET /admin/orders`
- `GET /admin/alerts`, `POST /admin/alerts/:id/acknowledge`, `GET /admin/alerts/count`
- `GET /admin/organizer-applications`, `PUT /admin/organizer-applications/:id/approve`, `PUT /admin/organizer-applications/:id/reject`

**Rate limits:** 60/min global, 10/min auth, 30/min per user on writes.

### Auth Flow

1. **Register:** Validate CPF + password → fraud score (IP velocity, disposable email) → create user (trust 50, or 30 if risky) → return user (no token)
2. **Login:** Fraud score IP → check blocked/locked → bcrypt verify → on fail: increment attempts (lock 30min after 5) → on success: JWT (24h, HS256, claims: sub, role, trust_score, jti)
3. **Middleware:** Verify JWT → check Redis blacklist (`blacklist:<jti>`) → set context
4. **Logout:** Blacklist JWT in Redis (TTL = remaining lifetime)

### Payment Flow

1. `POST /orders` → PENDING, atomically decrement available_tickets
2. `POST /payments/preference/:orderId` → MercadoPago preference → `init_point` URL → PROCESSING
3. User pays on MercadoPago checkout
4. Webhook: approved → APPROVED + generate tickets | rejected → REJECTED | charged_back → CHARGEBACK + trust=0
5. Cancel: only PENDING, restores available_tickets

### Fraud Detection

- **AuthScorer:** Registration (IP >5/hr blocks, disposable email +40) + Login (>20 failed/hr blocks)
- **PurchaseScorer:** Low trust, IP velocity, bulk buying >8 same event, account age <1h
- **Alerts:** Auto on score >=70 (WARNING), >=90 (CRITICAL), chargebacks, mass registrations

### CORS Config

```
AllowOrigins:  [FRONTEND_URL]
AllowMethods:  GET, POST, PUT, PATCH, DELETE, OPTIONS
AllowHeaders:  Origin, Content-Type, Authorization, X-Device-Fingerprint
AllowCredentials: true
```

### Middleware Stack

- **SecurityHeaders:** nosniff, DENY frame, XSS protection, strict referrer, HSTS
- **RequestID:** reads/generates X-Request-ID
- **RateLimit:** Redis sliding window, fail-open on Redis errors
- **Auth:** JWT verification + Redis blacklist check

---

## Database Schema

### Enums

```sql
order_status: PENDING, PROCESSING, APPROVED, REJECTED, CANCELLED, REFUNDED, CHARGEBACK
risk_level: LOW, MEDIUM, HIGH, CRITICAL
user_role: BUYER, ORGANIZER, ADMIN
event_category: SHOW, TEATRO, ESPORTES, FESTAS, CONFERENCIA, WORKSHOP, OUTRO
application_status: PENDING, APPROVED, REJECTED
```

### Tables

**users** — id (UUID PK), name, email (unique), password_hash, cpf (unique, 11 digits), role (default BUYER), email_verified, phone_number, phone_verified, trust_score (default 50.0), fraud_flags (default 0), is_blocked, block_reason, failed_login_attempts (default 0), locked_until, registration_ip, registration_user_agent, last_login_ip, last_login_at, password_changed_at, created_at, updated_at

**events** — id (UUID PK), organizer_id (FK users), name, description, venue, city, state (2-char), category (default OUTRO), event_date, total_tickets, available_tickets, price, image_url, is_active (default true), created_at, updated_at

**orders** — id (UUID PK), user_id (FK), event_id (FK), quantity (default 1), amount, currency (default BRL), status (default PENDING), mercadopago_id (unique), payment_method, buyer_ip, buyer_user_agent, buyer_fingerprint, fraud_score (default 0), fraud_checks (JSONB), is_high_risk (default false), created_at, updated_at

**tickets** — id (UUID PK), order_id (FK), event_id (FK), user_id (FK), code (unique, 32-hex), is_used (default false), used_at, created_at

**fraud_logs** — id (UUID PK), order_id, user_id (FK), risk_level, score, reason, details (JSONB), blocked (default false), created_at

**login_attempts** — id (UUID PK), user_id (FK), email, ip, user_agent, success, fail_reason, created_at

**device_fingerprints** — id (UUID PK), user_id (FK), fingerprint, first_seen, last_seen, times_seen (default 1), UNIQUE(user_id, fingerprint)

**alerts** — id (UUID PK), type, severity, title, message, metadata (JSONB, default {}), acknowledged (default false), acknowledged_by (FK users), acknowledged_at, created_at

**organizer_applications** — id (UUID PK), user_id (FK users, unique), phone, description, social_media_url?, website_url?, city, state (2-char), categories (TEXT[]), status (application_status, default PENDING), rejection_reason?, reviewed_by (FK users)?, reviewed_at?, created_at, updated_at

### Key Indexes

- orders: user_id, buyer_ip, created_at, status
- fraud_logs: user_id, created_at
- login_attempts: ip, email, created_at, user_id
- users: cpf, registration_ip
- events: organizer_id, category, city, event_date, is_active
- device_fingerprints: user_id, fingerprint
- alerts: severity, acknowledged, created_at DESC

---

## Environment Variables

### Frontend (frontend/.env.local)
- `NEXT_PUBLIC_API_URL` — default `http://localhost:8080`

### Backend (backend/.env)
- `DATABASE_URL` — **required** (use port 5433)
- `JWT_SECRET` — **required**
- `REDIS_URL` — default `redis://localhost:6379`
- `FRONTEND_URL` — default `http://localhost:3000`
- `BCRYPT_COST` — default 12
- `MERCADOPAGO_ACCESS_TOKEN` — needed for payments
- `PORT` — default 8080

---

## Dev Commands

```bash
./dev.sh start       # Docker + migrate + backend (air) + frontend (npm dev)
./dev.sh stop        # Kill ports 8080 + 3000
./dev.sh test        # go test ./... + vitest
./dev.sh build       # go build + npm run build
./dev.sh migrate     # Run migrations
./dev.sh status      # Docker + health
```

---

## Repository Interfaces

### user.Repository
Create, FindByEmail, FindByID, UpdateLoginSuccess, IncrementFailedLogins, RecordLoginAttempt, CountRecentRegistrationsByIP, CountRecentFailedLoginsByIP, UpdateTrustScore

### event.Repository
Create, FindByID, List (paginated+filtered), Update, Delete (soft), ListByOrganizer, DecrementAvailableTickets (atomic)

### order.Repository
Create, FindByID, ListByUser, UpdateStatus, UpdatePaymentInfo

### ticket.Repository
Create, FindByID, ListByUser, ListByOrder, MarkUsed (atomic)

### application.Repository
Create, FindByUserID, FindByID, List (status filter + pagination), UpdateStatus

---

## Critical Gotchas

1. **All user-facing text in pt-BR**
2. **PostgreSQL on port 5433** (not 5432)
3. **Redis URL needs `redis://` prefix**
4. **`X-Device-Fingerprint` must be in CORS AllowHeaders**
5. **`useSearchParams()` needs `<Suspense>` wrapper** (Next.js 16)
6. **AuthHandler constructor:** `(userRepo, fraudScorer, jwtSecret, bcryptCost, rdb)`
7. **Event delete is soft delete** (`is_active = false`)
8. **Order quantity:** `min=1, max=4`
9. **Tickets generated only after webhook confirms payment**
10. **AlertService + EmailService assigned to `_` in main.go** (not fully wired)
11. **Swag docs.go may have LeftDelim/RightDelim fields** needing removal

---

## Testing

### Backend
- Uses `testutil.MockUserRepo`, `miniredis`, `gin.TestMode`, `httptest`
- `fraud.NewAuthScorer(mockRepo, nil)` — nil pool is safe

### Frontend
- Vitest + jsdom + @testing-library/react + msw
- Tests in `src/__tests__/`
