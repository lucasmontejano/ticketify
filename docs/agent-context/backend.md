# Ticketify — Backend Agent Context

> Go/Gin REST API for a Brazilian ticket sales platform. All user-facing text/errors in pt-BR.

---

## Stack

- **Language:** Go
- **Framework:** Gin v1.11.0
- **Database:** PostgreSQL 16 via pgx/v5 (raw SQL, no ORM)
- **Cache:** Redis 7 via go-redis/v9
- **Auth:** JWT via golang-jwt/v5 (HS256, 24h expiry)
- **Payments:** MercadoPago Go SDK v1.8.0
- **Port:** 8080 (configurable via `PORT` env)
- **Hot reload:** Air (`.air.toml`)

---

## Directory Structure

```
backend/
├── cmd/server/main.go              # Entry point, router, CORS, dependency injection
├── .env                            # Environment variables
├── .air.toml                       # Air hot-reload config
├── docker-compose.yml              # PostgreSQL + Redis containers
├── go.mod / go.sum
├── docs/                           # Swagger auto-generated (docs.go, swagger.json/yaml)
├── migrations/                     # 7 SQL migration files (golang-migrate)
│   ├── 000001_initial_schema
│   ├── 000002_add_auth_fields
│   ├── 000003_add_security_fields
│   ├── 000004_enhance_events
│   ├── 000005_add_order_quantity
│   ├── 000006_device_fingerprints
│   └── 000007_alerts
└── internal/
    ├── config/config.go            # Config struct, Load() from .env
    ├── domain/
    │   ├── user/
    │   │   ├── model.go            # User, UserResponse, LoginAttempt structs
    │   │   ├── repository.go       # Repository interface
    │   │   └── cpf.go              # Server-side CPF validation (mod-11)
    │   ├── event/
    │   │   ├── model.go            # Event, CreateEventRequest, UpdateEventRequest, ListParams
    │   │   └── repository.go       # Repository interface
    │   ├── order/
    │   │   ├── model.go            # Order, CreateOrderRequest (qty binding: min=1,max=4)
    │   │   └── repository.go       # Repository interface
    │   ├── ticket/
    │   │   ├── model.go            # Ticket struct (code = 32-hex)
    │   │   └── repository.go       # Repository interface
    │   ├── application/
    │   │   ├── model.go            # OrganizerApplication, CreateRequest, RejectRequest
    │   │   └── repository.go       # Repository interface (Create, FindByUserID, FindByID, List, UpdateStatus)
    │   └── device/
    │       ├── model.go            # DeviceFingerprint struct
    │       └── repository.go       # Repository interface
    ├── handler/
    │   ├── auth.go                 # Register, Login, Logout, Refresh
    │   ├── auth_test.go
    │   ├── event.go                # ListEvents, GetEvent, CreateEvent, UpdateEvent, DeleteEvent, ListMyEvents
    │   ├── order.go                # CreateOrder, ListMyOrders, GetOrder, CancelOrder
    │   ├── ticket.go               # ListMyTickets, GetTicket, ValidateTicket
    │   ├── payment.go              # CreatePreference, Webhook
    │   ├── admin.go                # ListUsers, GetUser, BlockUser, UnblockUser, GetFraudLogs, GetStats, ListOrders
    │   ├── application.go          # SubmitApplication, GetMyApplication, ListApplications, ApproveApplication, RejectApplication
    │   ├── dashboard.go            # GetEventStats, GetAttendees, GetRevenue
    │   └── alert.go                # ListAlerts, AcknowledgeAlert, GetUnacknowledgedCount
    ├── middleware/
    │   ├── auth.go                 # AuthRequired, RoleRequired, BlacklistToken
    │   ├── auth_test.go
    │   ├── rate_limit.go           # RateLimit (by IP), RateLimitByUser (by user ID)
    │   ├── rate_limit_test.go
    │   ├── request_id.go           # X-Request-ID generation
    │   └── security_headers.go     # OWASP security headers
    ├── fraud/
    │   ├── auth_scorer.go          # AuthScorer: ScoreRegistration, ScoreLogin, RecordFraudLog
    │   ├── auth_scorer_test.go
    │   ├── purchase_scorer.go      # PurchaseScorer: ScorePurchase
    │   ├── fraud_service.go        # Shared FraudService
    │   └── velocity_checker.go     # Velocity check helpers
    ├── payment/
    │   └── mercadopago.go          # MercadoPago SDK wrapper: CreatePreference, GetPayment
    ├── service/
    │   ├── order_service.go        # CreateOrder, GenerateTickets, CancelOrder
    │   ├── payment_service.go      # CreatePreference, ProcessWebhook
    │   ├── alert_service.go        # CreateAlert, OnHighFraudScore, OnChargeback (assigned to _ in main)
    │   └── email_service.go        # SMTP email service (assigned to _ in main)
    ├── repository/
    │   ├── postgres/
    │   │   ├── db.go               # Connect() → *pgxpool.Pool
    │   │   ├── user.go             # UserRepository (all interface methods)
    │   │   ├── event.go            # EventRepository
    │   │   ├── order.go            # OrderRepository
    │   │   ├── ticket.go           # TicketRepository
    │   │   ├── application.go     # ApplicationRepository (organizer applications)
    │   │   └── device.go           # DeviceRepository
    │   └── redis/
    │       ├── client.go           # Connect() → *redis.Client (needs redis:// prefix)
    │       └── rate_limiter.go     # RateLimiter with sliding window
    └── testutil/
        └── mocks.go                # MockUserRepo (in-memory)
```

---

## Domain Models

### User (`internal/domain/user/model.go`)

```go
type User struct {
    ID                  string     // UUID
    Name                string
    Email               string     // unique
    PasswordHash        string     // json:"-"
    CPF                 *string    // unique, 11 digits
    Role                string     // BUYER | ORGANIZER | ADMIN
    EmailVerified       bool
    PhoneNumber         *string
    PhoneVerified       bool
    TrustScore          float64    // 0-100, default 50
    FraudFlags          int        // default 0
    IsBlocked           bool
    BlockReason         *string
    FailedLoginAttempts int        // json:"-", locks after 5 for 30min
    LockedUntil         *time.Time // json:"-"
    RegistrationIP      *string    // json:"-"
    RegistrationUA      *string    // json:"-"
    LastLoginIP         *string    // json:"-"
    LastLoginAt         *time.Time // json:"-"
    CreatedAt           time.Time
    UpdatedAt           time.Time
}

type UserResponse struct {
    ID, Name, Email, Role string
    CPF *string
    TrustScore float64
    IsBlocked bool
    CreatedAt time.Time
}

type LoginAttempt struct {
    ID, UserID, Email, IP string
    UserAgent *string
    Success bool
    FailReason *string
}
```

### Event (`internal/domain/event/model.go`)

```go
type Event struct {
    ID               string
    Name             string
    Description      string
    Venue            string
    City             string     // nullable
    State            string     // 2-char code (e.g. "SP")
    Category         string     // SHOW|TEATRO|ESPORTES|FESTAS|CONFERENCIA|WORKSHOP|OUTRO
    EventDate        time.Time
    TotalTickets     int
    AvailableTickets int        // decremented atomically
    Price            float64
    ImageURL         *string
    IsActive         bool       // soft delete = false
    OrganizerID      string     // FK users
    CreatedAt        time.Time
    UpdatedAt        time.Time
}

type CreateEventRequest struct {
    Name        string  `binding:"required"`
    Description string  `binding:"required"`
    Venue       string  `binding:"required"`
    City        string
    State       string
    Category    string
    EventDate   string  `binding:"required"` // parsed as time
    TotalTickets int    `binding:"required,min=1"`
    Price       float64 `binding:"required,min=0"`
    ImageURL    string
}

type ListParams struct {
    Page, Limit    int
    Category, City, Search string
}
```

### Order (`internal/domain/order/model.go`)

```go
type Order struct {
    ID               string
    UserID           string
    EventID          string
    Quantity         int        // 1-4
    Amount           float64    // Price * Quantity
    Currency         string     // "BRL"
    Status           string     // PENDING|PROCESSING|APPROVED|REJECTED|CANCELLED|REFUNDED|CHARGEBACK
    MercadoPagoID    *string
    PaymentMethod    *string
    BuyerIP          string     // json:"-"
    BuyerUserAgent   *string    // json:"-"
    BuyerFingerprint *string    // json:"-"
    FraudScore       float64
    FraudChecks      *string    // json:"-" JSONB
    IsHighRisk       bool
    CreatedAt        time.Time
    UpdatedAt        time.Time
}

type CreateOrderRequest struct {
    EventID  string `json:"event_id" binding:"required"`
    Quantity int    `json:"quantity" binding:"required,min=1,max=4"`
}
```

### Ticket (`internal/domain/ticket/model.go`)

```go
type Ticket struct {
    ID        string
    OrderID   string
    EventID   string
    UserID    string
    Code      string     // 32-char hex (crypto/rand 16 bytes)
    IsUsed    bool
    UsedAt    *time.Time
    CreatedAt time.Time
}
```

### OrganizerApplication (`internal/domain/application/model.go`)

```go
type OrganizerApplication struct {
    ID              string     // UUID
    UserID          string     // FK users (unique per user)
    Phone           string
    Description     string
    SocialMediaURL  *string
    WebsiteURL      *string
    City            string
    State           string     // 2-char code
    Categories      []string   // TEXT[] (event categories)
    Status          string     // PENDING | APPROVED | REJECTED
    RejectionReason *string
    ReviewedBy      *string    // FK users (admin)
    ReviewedAt      *time.Time
    CreatedAt       time.Time
    UpdatedAt       time.Time
    UserName        *string    // joined from users (admin listing)
    UserEmail       *string    // joined from users (admin listing)
}

type CreateRequest struct {
    Phone          string   `binding:"required"`
    Description    string   `binding:"required"`
    SocialMediaURL *string
    WebsiteURL     *string
    City           string   `binding:"required"`
    State          string   `binding:"required,len=2"`
    Categories     []string `binding:"required,min=1"`
}

type RejectRequest struct {
    Reason string `binding:"required"`
}
```

---

## Repository Interfaces

### user.Repository
```go
Create(ctx, *User) error
FindByEmail(ctx, email string) (*User, error)
FindByID(ctx, id string) (*User, error)
UpdateLoginSuccess(ctx, userID, ip string) error
IncrementFailedLogins(ctx, userID string) error        // locks after 5 (30 min)
RecordLoginAttempt(ctx, *LoginAttempt) error
CountRecentRegistrationsByIP(ctx, ip string, window time.Duration) (int, error)
CountRecentFailedLoginsByIP(ctx, ip string, window time.Duration) (int, error)
UpdateTrustScore(ctx, userID string, score float64) error
```

### event.Repository
```go
Create(ctx, *Event) error
FindByID(ctx, id string) (*Event, error)
List(ctx, ListParams) ([]*Event, int, error)           // events + total count
Update(ctx, *Event) error
Delete(ctx, id string) error                           // soft delete (is_active=false)
ListByOrganizer(ctx, organizerID string) ([]*Event, error)
DecrementAvailableTickets(ctx, eventID string, qty int) error  // atomic
```

### order.Repository
```go
Create(ctx, *Order) error
FindByID(ctx, id string) (*Order, error)
ListByUser(ctx, userID string) ([]*Order, error)
UpdateStatus(ctx, id, status string) error
UpdatePaymentInfo(ctx, id, mercadopagoID, paymentMethod string) error
```

### ticket.Repository
```go
Create(ctx, *Ticket) error
FindByID(ctx, id string) (*Ticket, error)
ListByUser(ctx, userID string) ([]*Ticket, error)
ListByOrder(ctx, orderID string) ([]*Ticket, error)
MarkUsed(ctx, id string) error                         // atomic, fails if already used
```

### application.Repository
```go
Create(ctx, *OrganizerApplication) error
FindByUserID(ctx, userID string) (*OrganizerApplication, error)
FindByID(ctx, id string) (*OrganizerApplication, error)  // JOINs users for name/email
List(ctx, status string, limit, offset int) ([]*OrganizerApplication, int, error)  // JOINs users
UpdateStatus(ctx, id, status string, rejectionReason *string, reviewedBy string) error
```

---

## API Endpoints (all under `/v1/`)

### Public (no auth)
| Method | Path | Handler | Rate Limit |
|---|---|---|---|
| GET | /health | inline | — |
| GET | /v1/ping | inline | 60/min |
| POST | /v1/auth/register | AuthHandler.Register | 10/min |
| POST | /v1/auth/login | AuthHandler.Login | 10/min |
| GET | /v1/events | EventHandler.ListEvents | 60/min |
| GET | /v1/events/:id | EventHandler.GetEvent | 60/min |
| POST | /v1/payments/webhook | PaymentHandler.Webhook | 60/min |

### Authenticated (Bearer JWT)
| Method | Path | Handler | Rate Limit |
|---|---|---|---|
| POST | /v1/auth/logout | AuthHandler.Logout | — |
| POST | /v1/auth/refresh | AuthHandler.Refresh | — |
| POST | /v1/orders | OrderHandler.CreateOrder | 30/min/user |
| GET | /v1/orders/me | OrderHandler.ListMyOrders | — |
| GET | /v1/orders/:id | OrderHandler.GetOrder | — |
| POST | /v1/orders/:id/cancel | OrderHandler.CancelOrder | — |
| GET | /v1/tickets/me | TicketHandler.ListMyTickets | — |
| GET | /v1/tickets/:id | TicketHandler.GetTicket | — |
| POST | /v1/payments/preference/:orderId | PaymentHandler.CreatePreference | — |
| POST | /v1/organizer-applications | ApplicationHandler.SubmitApplication | — |
| GET | /v1/organizer-applications/me | ApplicationHandler.GetMyApplication | — |

### Organizer (ORGANIZER | ADMIN)
| Method | Path | Handler |
|---|---|---|
| POST | /v1/events | EventHandler.CreateEvent |
| PUT | /v1/events/:id | EventHandler.UpdateEvent |
| DELETE | /v1/events/:id | EventHandler.DeleteEvent |
| GET | /v1/dashboard/events | EventHandler.ListMyEvents |
| GET | /v1/dashboard/events/:id/stats | DashboardHandler.GetEventStats |
| GET | /v1/dashboard/events/:id/attendees | DashboardHandler.GetAttendees |
| GET | /v1/dashboard/revenue | DashboardHandler.GetRevenue |
| POST | /v1/tickets/:id/validate | TicketHandler.ValidateTicket |

### Admin (ADMIN only)
| Method | Path | Handler |
|---|---|---|
| GET | /v1/admin/users | AdminHandler.ListUsers |
| GET | /v1/admin/users/:id | AdminHandler.GetUser |
| POST | /v1/admin/users/:id/block | AdminHandler.BlockUser |
| POST | /v1/admin/users/:id/unblock | AdminHandler.UnblockUser |
| GET | /v1/admin/fraud-logs | AdminHandler.GetFraudLogs |
| GET | /v1/admin/stats | AdminHandler.GetStats |
| GET | /v1/admin/orders | AdminHandler.ListOrders |
| GET | /v1/admin/alerts | AlertHandler.ListAlerts |
| POST | /v1/admin/alerts/:id/acknowledge | AlertHandler.AcknowledgeAlert |
| GET | /v1/admin/alerts/count | AlertHandler.GetUnacknowledgedCount |
| GET | /v1/admin/organizer-applications | ApplicationHandler.ListApplications |
| PUT | /v1/admin/organizer-applications/:id/approve | ApplicationHandler.ApproveApplication |
| PUT | /v1/admin/organizer-applications/:id/reject | ApplicationHandler.RejectApplication |

---

## Auth Flow

### Register
1. Validate: password (min 8, uppercase, lowercase, digit) + CPF (mod-11 checksum)
2. Fraud score: IP velocity (>5 registrations/hr → block), disposable email (+40)
3. If `risk.Block == true` → 429
4. Check email uniqueness → bcrypt hash (cost from config, default 12)
5. Create user: trust_score = 50 (or 30 if HIGH risk)
6. Return `{ user: UserResponse }` (201) — no token

### Login
1. Fraud score IP (failed login velocity)
2. Find user by email → check `is_blocked` → check `locked_until`
3. bcrypt compare password
4. **Fail:** record attempt, increment `failed_login_attempts` (lock 30min after 5)
5. **Success:** reset failed count, update `last_login_ip`/`last_login_at`, record attempt
6. Generate JWT: claims `{ sub, role, trust_score, jti, exp (24h), iat }`
7. Return `{ token, user }`

### JWT Claims
```json
{
  "sub": "<user_uuid>",
  "role": "BUYER|ORGANIZER|ADMIN",
  "trust_score": 50.0,
  "jti": "<uuid>",
  "exp": 1234567890,
  "iat": 1234567890
}
```

### AuthRequired Middleware
1. Extract Bearer token from `Authorization` header
2. Parse + verify JWT (HS256 with `JWT_SECRET`)
3. Check Redis blacklist: `blacklist:<jti>`
4. Set in Gin context: `user_id`, `role`, `trust_score`, `jti`, `token_exp`

### Logout
- Add to Redis: `blacklist:<jti>` with TTL = remaining token lifetime

---

## Payment Flow (MercadoPago)

1. `POST /v1/orders` → create order PENDING, atomically decrement `available_tickets`
2. `POST /v1/payments/preference/:orderId` → validate order → MercadoPago SDK → create preference (items, email, back_urls) → update order to PROCESSING → return `{ id, init_point }`
3. User pays on MercadoPago hosted checkout
4. `POST /v1/payments/webhook` → payload: `{ action, data: { id } }` + query `external_reference`, `status`
   - `approved` → APPROVED + GenerateTickets (N tickets with random 32-hex codes)
   - `rejected|cancelled` → REJECTED
   - `in_process|pending` → PROCESSING
   - `refunded` → REFUNDED
   - `charged_back` → CHARGEBACK + UpdateTrustScore(user, 0)
5. Back URLs: `{FRONTEND_URL}/payment/success|failure|pending?order_id=<id>`
6. AutoReturn only for non-localhost URLs

### Cancel
- Only PENDING orders → restores `available_tickets`

---

## Fraud Detection

### AuthScorer (`internal/fraud/auth_scorer.go`)

**ScoreRegistration:**
- IP velocity (1h window): >5 → score 80 + block, >3 → +50, >1 → +20
- Disposable email domains (13 known): +40
- Risk: >=70 CRITICAL (block), >=50 HIGH, >=20 MEDIUM, else LOW

**ScoreLogin:**
- Failed login IP velocity (1h): >20 → +90 + block (credential stuffing), >10 → +60, >5 → +30

**RecordFraudLog:** Insert into `fraud_logs`. Has nil check on pool (safe for tests).

### PurchaseScorer (`internal/fraud/purchase_scorer.go`)
- Low trust (<30): +40, (<40): +20
- IP order velocity (1h): >5 → +50, >2 → +20
- Bulk buying same event (>8 total): +60
- Account age <1h: +30, <24h: +15

### Alert Triggers (`internal/service/alert_service.go`)
- Score >=70: WARNING alert, >=90: CRITICAL
- Chargeback: CRITICAL
- Mass registrations: WARNING
- High order velocity: WARNING

---

## Middleware

### SecurityHeaders
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS (HTTPS only)

### RequestID
Reads `X-Request-ID` or generates UUID. Sets in context + response header.

### RateLimit
Redis sliding window. Key: `rl:ip:<ip>:<bucket>`. Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After`. Fail-open on Redis errors.

### CORS
```go
AllowOrigins:     []string{cfg.FrontendURL}
AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"}
AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "X-Device-Fingerprint"}
ExposeHeaders:    []string{"Content-Length"}
AllowCredentials: true
```

---

## Environment Variables

| Variable | Default | Required |
|---|---|---|
| DATABASE_URL | — | **YES** (port 5433) |
| JWT_SECRET | — | **YES** |
| REDIS_URL | redis://localhost:6379 | No |
| REDIS_PASSWORD | — | No |
| FRONTEND_URL | http://localhost:3000 | No |
| PORT | 8080 | No |
| BCRYPT_COST | 12 | No |
| MERCADOPAGO_ACCESS_TOKEN | — | No (payments won't work) |
| MERCADOPAGO_WEBHOOK_SECRET | — | No |
| SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM | — | No |
| ENV | development | No |

---

## Commands

```bash
air                            # Hot reload dev server
go run ./cmd/server            # Direct run
go build ./cmd/server          # Build binary
go test ./... -v               # Run all tests
docker-compose up -d           # Start PostgreSQL + Redis
docker-compose down            # Stop containers
migrate -path migrations -database "$DATABASE_URL" up    # Migrate
migrate -path migrations -database "$DATABASE_URL" down  # Rollback
```

---

## Testing

- **MockUserRepo** in `testutil/mocks.go` — in-memory implementation
- **miniredis** (`alicebob/miniredis/v2`) — in-memory Redis for tests
- `gin.SetMode(gin.TestMode)` + `httptest.NewRequest` + `httptest.NewRecorder`
- `fraud.NewAuthScorer(mockRepo, nil)` — nil pool is safe (has nil check)
- Test files: `handler/auth_test.go`, `fraud/auth_scorer_test.go`, `middleware/auth_test.go`, `middleware/rate_limit_test.go`

---

## Dependencies

| Package | Purpose |
|---|---|
| gin v1.11.0 | HTTP router |
| gin-contrib/cors v1.7.6 | CORS |
| golang-jwt/jwt/v5 | JWT |
| jackc/pgx/v5 | PostgreSQL (pgxpool) |
| redis/go-redis/v9 | Redis |
| joho/godotenv | .env loading |
| golang.org/x/crypto | bcrypt |
| mercadopago/sdk-go v1.8.0 | Payments |
| google/uuid | UUID gen |
| swaggo/gin-swagger | Swagger UI |
| swaggo/swag v1.8.12 | Swagger docs |
| alicebob/miniredis/v2 | Test Redis |

---

## Critical Gotchas

1. **All error messages and responses in pt-BR**
2. **PostgreSQL on port 5433** (Docker maps 5432→5433)
3. **Redis URL needs `redis://` prefix** for go-redis ParseURL
4. **`X-Device-Fingerprint` in CORS AllowHeaders** — missing it causes CORS errors
5. **AuthHandler constructor:** `NewAuthHandler(userRepo, fraudScorer, jwtSecret, bcryptCost, rdb)`
6. **Event delete = soft delete** (sets `is_active = false`)
7. **Order quantity binding:** `min=1, max=4`
8. **Tickets generated only after webhook** confirms payment, not at order creation
9. **AlertService + EmailService** exist but are assigned to `_` in main.go (not wired into handlers)
10. **Swag-generated docs.go** may have `LeftDelim`/`RightDelim` fields that need removal
11. **Event category requires `::event_category` cast** in SQL queries
