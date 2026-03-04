# Ticketify — Database Agent Context

> PostgreSQL 16 database for a Brazilian ticket sales platform. All enums and text in pt-BR where applicable.

---

## Infrastructure

- **Engine:** PostgreSQL 16 (Alpine Docker image)
- **Host port:** **5433** (mapped from container 5432)
- **Database:** `ticketify_dev`
- **Credentials:** `postgres` / `postgres`
- **Driver:** pgx/v5 (Go) via `pgxpool`
- **Migrations:** golang-migrate, SQL files in `backend/migrations/`
- **Redis:** 7 (Alpine), port 6379 — used for rate limiting + JWT blacklist, not for DB caching

---

## Docker Compose

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: ticketify_postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: ticketify_dev
    ports:
      - "5433:5432"
    volumes:
      - ticketify_postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: ticketify_redis
    ports:
      - "6379:6379"
```

---

## Extensions

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

---

## Enums

```sql
CREATE TYPE order_status AS ENUM (
  'PENDING', 'PROCESSING', 'APPROVED', 'REJECTED', 'CANCELLED', 'REFUNDED', 'CHARGEBACK'
);

CREATE TYPE risk_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

CREATE TYPE user_role AS ENUM ('BUYER', 'ORGANIZER', 'ADMIN');

CREATE TYPE event_category AS ENUM (
  'SHOW', 'TEATRO', 'ESPORTES', 'FESTAS', 'CONFERENCIA', 'WORKSHOP', 'OUTRO'
);

CREATE TYPE application_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
```

---

## Tables

### users

```sql
CREATE TABLE users (
    id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email                 VARCHAR(255) NOT NULL UNIQUE,
    email_verified        BOOLEAN NOT NULL DEFAULT false,
    phone_number          VARCHAR(20),
    phone_verified        BOOLEAN NOT NULL DEFAULT false,
    trust_score           DECIMAL(5,2) NOT NULL DEFAULT 50.0,
    fraud_flags           INTEGER NOT NULL DEFAULT 0,
    is_blocked            BOOLEAN NOT NULL DEFAULT false,
    block_reason          TEXT,
    last_login_ip         VARCHAR(45),
    last_login_at         TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Added in migration 2:
    name                  VARCHAR(255) NOT NULL,
    password_hash         VARCHAR(255) NOT NULL,
    cpf                   VARCHAR(11) UNIQUE,
    role                  user_role NOT NULL DEFAULT 'BUYER',
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until          TIMESTAMPTZ,
    registration_ip       VARCHAR(45),
    registration_user_agent TEXT,
    -- Added in migration 3:
    password_changed_at   TIMESTAMPTZ
);
```

**Indexes:**
- `idx_users_cpf` ON users(cpf)
- `idx_users_registration_ip` ON users(registration_ip)
- Unique on `email`, unique on `cpf`

**Notes:**
- `trust_score` ranges 0-100, starts at 50.0 (or 30.0 for high-risk registrations)
- `locked_until` set to NOW() + 30 min after 5 failed login attempts
- `cpf` stores 11 raw digits (no formatting), validated with mod-11 checksum
- `role` determines access: BUYER (default), ORGANIZER (can create events), ADMIN (full access)

---

### events

```sql
CREATE TABLE events (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name              VARCHAR(255) NOT NULL,
    description       TEXT NOT NULL,
    venue             VARCHAR(255) NOT NULL,
    event_date        TIMESTAMPTZ NOT NULL,
    total_tickets     INTEGER NOT NULL,
    price             DECIMAL(10,2) NOT NULL,
    is_active         BOOLEAN NOT NULL DEFAULT true,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Added in migration 4:
    organizer_id      UUID REFERENCES users(id),
    category          event_category NOT NULL DEFAULT 'OUTRO',
    image_url         TEXT,
    city              VARCHAR(100),
    state             VARCHAR(2),
    available_tickets INTEGER
);
```

**Indexes:**
- `idx_events_organizer_id` ON events(organizer_id)
- `idx_events_category` ON events(category)
- `idx_events_city` ON events(city)
- `idx_events_event_date` ON events(event_date)
- `idx_events_is_active` ON events(is_active)

**Notes:**
- `available_tickets` decremented atomically via `UPDATE events SET available_tickets = available_tickets - $1 WHERE id = $2 AND available_tickets >= $1`
- Delete is soft: sets `is_active = false`
- `category` requires `::event_category` cast in SQL queries
- `state` is 2-char Brazilian state code (e.g., "SP", "RJ", "MG")

---

### orders

```sql
CREATE TABLE orders (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id           UUID NOT NULL REFERENCES users(id),
    event_id          UUID NOT NULL REFERENCES events(id),
    amount            DECIMAL(10,2) NOT NULL,
    currency          VARCHAR(3) NOT NULL DEFAULT 'BRL',
    status            order_status NOT NULL DEFAULT 'PENDING',
    mercadopago_id    VARCHAR(255) UNIQUE,
    payment_method    VARCHAR(50),
    buyer_ip          VARCHAR(45) NOT NULL,
    buyer_user_agent  TEXT,
    buyer_fingerprint VARCHAR(255),
    fraud_score       DECIMAL(5,2) NOT NULL DEFAULT 0,
    fraud_checks      JSONB,
    is_high_risk      BOOLEAN NOT NULL DEFAULT false,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Added in migration 5:
    quantity          INTEGER NOT NULL DEFAULT 1
);
```

**Indexes:**
- `idx_orders_user_id` ON orders(user_id)
- `idx_orders_buyer_ip` ON orders(buyer_ip)
- `idx_orders_created_at` ON orders(created_at)
- `idx_orders_status` ON orders(status)

**Notes:**
- `quantity` constrained to 1-4 at application level (Gin binding: `min=1,max=4`)
- `amount` = event price * quantity
- `mercadopago_id` set after payment preference created
- `fraud_checks` stores JSONB details of fraud scoring results
- Status flow: PENDING → PROCESSING → APPROVED/REJECTED/CANCELLED/REFUNDED/CHARGEBACK

---

### tickets

```sql
CREATE TABLE tickets (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id   UUID NOT NULL REFERENCES orders(id),
    event_id   UUID NOT NULL REFERENCES events(id),
    user_id    UUID NOT NULL REFERENCES users(id),
    code       VARCHAR(50) NOT NULL UNIQUE,
    is_used    BOOLEAN NOT NULL DEFAULT false,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Notes:**
- `code` is 32-char hex string (16 random bytes from crypto/rand)
- Generated only after payment webhook confirms APPROVED status (not at order creation)
- N tickets generated per order (N = order.quantity)
- `MarkUsed` is atomic: `UPDATE tickets SET is_used = true, used_at = NOW() WHERE id = $1 AND is_used = false`

---

### fraud_logs

```sql
CREATE TABLE fraud_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id    VARCHAR(255),
    user_id     UUID REFERENCES users(id),
    risk_level  risk_level NOT NULL,
    score       DECIMAL(5,2) NOT NULL,
    reason      TEXT NOT NULL,
    details     JSONB,
    blocked     BOOLEAN NOT NULL DEFAULT false,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Indexes:**
- `idx_fraud_logs_user_id` ON fraud_logs(user_id)
- `idx_fraud_logs_created_at` ON fraud_logs(created_at)

**Notes:**
- `order_id` is VARCHAR (not UUID FK) — can store non-UUID identifiers
- `details` stores arbitrary JSONB context (IP, email, scores breakdown)
- Created by `fraud.AuthScorer.RecordFraudLog()`

---

### login_attempts

```sql
CREATE TABLE login_attempts (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID REFERENCES users(id),
    email       VARCHAR(255) NOT NULL,
    ip          VARCHAR(45) NOT NULL,
    user_agent  TEXT,
    success     BOOLEAN NOT NULL,
    fail_reason VARCHAR(50),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Indexes:**
- `idx_login_attempts_ip` ON login_attempts(ip)
- `idx_login_attempts_email` ON login_attempts(email)
- `idx_login_attempts_created_at` ON login_attempts(created_at)
- `idx_login_attempts_user_id` ON login_attempts(user_id)

**Notes:**
- `user_id` is null for failed logins where email doesn't match any user
- `fail_reason` values: "invalid_credentials", "account_blocked", "account_locked", etc.

---

### device_fingerprints

```sql
CREATE TABLE device_fingerprints (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id),
    fingerprint VARCHAR(255) NOT NULL,
    first_seen  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    times_seen  INTEGER NOT NULL DEFAULT 1,
    UNIQUE(user_id, fingerprint)
);
```

**Indexes:**
- `idx_device_fingerprints_user_id` ON device_fingerprints(user_id)
- `idx_device_fingerprints_fingerprint` ON device_fingerprints(fingerprint)

**Notes:**
- Tracks unique device fingerprints per user
- `times_seen` incremented on each login from same device
- `last_seen` updated on each visit

---

### alerts

```sql
CREATE TABLE alerts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type            VARCHAR(50) NOT NULL,
    severity        VARCHAR(20) NOT NULL,
    title           VARCHAR(255) NOT NULL,
    message         TEXT NOT NULL,
    metadata        JSONB NOT NULL DEFAULT '{}',
    acknowledged    BOOLEAN NOT NULL DEFAULT false,
    acknowledged_by UUID REFERENCES users(id),
    acknowledged_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**Indexes:**
- `idx_alerts_severity` ON alerts(severity)
- `idx_alerts_acknowledged` ON alerts(acknowledged)
- `idx_alerts_created_at` ON alerts(created_at DESC)

**Notes:**
- `type` values: FRAUD_SCORE, CHARGEBACK, MASS_REGISTRATION, ORDER_VELOCITY
- `severity` values: INFO, WARNING, CRITICAL
- `acknowledged_by` references the admin user who acknowledged
- `metadata` stores type-specific context (user IDs, scores, IPs, etc.)

---

### organizer_applications

```sql
CREATE TABLE organizer_applications (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES users(id) UNIQUE,
  phone            VARCHAR(20) NOT NULL,
  description      TEXT NOT NULL,
  social_media_url VARCHAR(500),
  website_url      VARCHAR(500),
  city             VARCHAR(255) NOT NULL,
  state            VARCHAR(2) NOT NULL,
  categories       TEXT[] NOT NULL,
  status           application_status DEFAULT 'PENDING',
  rejection_reason TEXT,
  reviewed_by      UUID REFERENCES users(id),
  reviewed_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);
```

**Indexes:**
- `idx_organizer_applications_user_id` ON organizer_applications(user_id)
- `idx_organizer_applications_status` ON organizer_applications(status)

**Notes:**
- One application per user (UNIQUE on user_id). Rejected applications are deleted on resubmission.
- On approval, the handler also promotes the user's role to ORGANIZER (`UPDATE users SET role = 'ORGANIZER'`).
- `categories` is a PostgreSQL TEXT array storing event categories the applicant intends to organize.
- `status` requires `::application_status` cast in SQL queries.

---

## Migration Files

| File | Description |
|---|---|
| 000001_initial_schema | users, events, orders, tickets, fraud_logs, login_attempts + enums + indexes |
| 000002_add_auth_fields | name, password_hash, cpf, role, failed_login_attempts, locked_until, registration_ip/ua to users |
| 000003_add_security_fields | password_changed_at to users |
| 000004_enhance_events | organizer_id, category, image_url, city, state, available_tickets to events + indexes |
| 000005_add_order_quantity | quantity column to orders |
| 000006_device_fingerprints | device_fingerprints table |
| 000007_alerts | alerts table |
| 000008–000016 | Various enhancements (ticket types, transfers, waitlists, audit logs, etc.) |
| 000017_organizer_applications | organizer_applications table + application_status enum |

### Migration Commands

```bash
# Run all pending migrations
migrate -path migrations -database "$DATABASE_URL" up

# Rollback last migration
migrate -path migrations -database "$DATABASE_URL" down 1

# Rollback all migrations
migrate -path migrations -database "$DATABASE_URL" down

# Force version (fix dirty state)
migrate -path migrations -database "$DATABASE_URL" force <version>
```

---

## Redis Usage

Redis is used for operational data, not DB caching:

### Rate Limiting
- Key pattern: `rl:ip:<client_ip>:<window_bucket>`
- Sliding window counter with TTL
- Fail-open on Redis errors

### JWT Blacklist (Logout)
- Key pattern: `blacklist:<jti>`
- Value: "1"
- TTL: remaining token lifetime (up to 24h)
- Checked by AuthRequired middleware on every request

---

## Common Query Patterns

### Atomic ticket decrement
```sql
UPDATE events SET available_tickets = available_tickets - $1
WHERE id = $2 AND available_tickets >= $1
```
Returns error if insufficient tickets.

### Atomic ticket validation
```sql
UPDATE tickets SET is_used = true, used_at = NOW()
WHERE id = $1 AND is_used = false
```
Returns error if already used.

### Event listing with filters
```sql
SELECT * FROM events WHERE is_active = true
  AND ($1 = '' OR category = $1::event_category)
  AND ($2 = '' OR city ILIKE '%' || $2 || '%')
  AND ($3 = '' OR name ILIKE '%' || $3 || '%' OR description ILIKE '%' || $3 || '%')
ORDER BY event_date ASC
LIMIT $4 OFFSET $5
```

### IP velocity check (fraud)
```sql
SELECT COUNT(*) FROM users
WHERE registration_ip = $1 AND created_at > $2
```

### Failed login velocity
```sql
SELECT COUNT(*) FROM login_attempts
WHERE ip = $1 AND success = false AND created_at > $2
```

---

## Connection

```go
// PostgreSQL
pool, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))

// DATABASE_URL format:
// postgres://postgres:postgres@localhost:5433/ticketify_dev?sslmode=disable
```

```go
// Redis
opt, _ := redis.ParseURL(os.Getenv("REDIS_URL"))  // needs redis:// prefix
client := redis.NewClient(opt)

// REDIS_URL format:
// redis://localhost:6379
```
