# Ticketify — Frontend Agent Context

> Next.js 16 frontend for a Brazilian ticket sales platform. All user-facing text in pt-BR.

---

## Stack

- **Framework:** Next.js 16 (App Router) with `src/` directory
- **UI:** React 19, TypeScript, Tailwind CSS 4
- **Path alias:** `@/*` → `./src/*`
- **Dev server:** port 3000
- **API:** Communicates with Go backend at `NEXT_PUBLIC_API_URL` (default `http://localhost:8080`)

---

## Directory Structure

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (AuthProvider, Navbar, Footer)
│   ├── page.tsx                  # Landing page (hero, features, testimonials)
│   ├── error.tsx                 # Error boundary
│   ├── not-found.tsx             # 404 page
│   ├── globals.css
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── events/
│   │   ├── page.tsx              # Browse events (filters, pagination)
│   │   ├── create/page.tsx       # Create event (ORGANIZER only)
│   │   └── [id]/
│   │       ├── page.tsx          # Event detail
│   │       └── checkout/page.tsx # Checkout flow
│   ├── orders/
│   │   ├── page.tsx              # User orders list
│   │   └── [id]/page.tsx         # Order detail
│   ├── tickets/
│   │   └── [id]/page.tsx         # Ticket detail
│   ├── payment/
│   │   ├── success/page.tsx      # MercadoPago success callback
│   │   ├── failure/page.tsx      # MercadoPago failure callback
│   │   └── pending/page.tsx      # MercadoPago pending callback
│   ├── profile/page.tsx          # User profile
│   ├── become-organizer/page.tsx # Organizer application form (BUYER only)
│   ├── dashboard/
│   │   ├── layout.tsx            # Sidebar navigation
│   │   ├── page.tsx              # Organizer overview (events + revenue)
│   │   └── events/[id]/page.tsx  # Event stats + attendees
│   └── admin/
│       ├── layout.tsx            # Admin sidebar navigation
│       ├── page.tsx              # Platform stats dashboard
│       ├── users/
│       │   ├── page.tsx          # User list
│       │   └── [id]/page.tsx     # User detail + block/unblock
│       ├── orders/page.tsx       # All orders with fraud scores
│       ├── fraud/page.tsx        # Fraud logs
│       ├── organizer-applications/page.tsx  # Review organizer applications
│       └── alerts/page.tsx       # Alert management
├── components/
│   ├── ui/
│   │   ├── Button.tsx            # Reusable button (variants, sizes)
│   │   ├── Card.tsx              # Card container
│   │   └── Input.tsx             # Input with label + error display
│   ├── layout/
│   │   ├── Navbar.tsx            # Top nav (role-aware links)
│   │   └── Footer.tsx
│   ├── events/
│   │   ├── EventCard.tsx         # Event card for listing
│   │   └── EventFilters.tsx      # Category/city/search filters
│   └── forms/
│       ├── LoginForm.tsx         # Login form
│       ├── RegisterForm.tsx      # Registration form
│       └── EventForm.tsx         # Create/edit event form
├── contexts/
│   └── AuthContext.tsx           # Auth state management
├── hooks/
│   └── useFingerprint.ts         # Device fingerprint hook
└── lib/
    ├── api-client.ts             # Typed HTTP client
    ├── fingerprint.ts            # FingerprintJS integration
    └── utils.ts                  # CPF/email/password validation
```

---

## Pages Reference

| Route | Auth | Role | Purpose |
|---|---|---|---|
| `/` | No | — | Landing page |
| `/login` | No | — | Login form |
| `/register` | No | — | Registration form |
| `/events` | No | — | Browse events with filters/pagination |
| `/events/:id` | No | — | Event detail |
| `/events/:id/checkout` | Yes | — | Checkout flow |
| `/events/create` | Yes | ORGANIZER | Create event form |
| `/orders` | Yes | — | User orders list |
| `/orders/:id` | Yes | — | Order detail |
| `/tickets/:id` | Yes | — | Ticket detail |
| `/payment/success` | No | — | MercadoPago callback |
| `/payment/failure` | No | — | MercadoPago callback |
| `/payment/pending` | No | — | MercadoPago callback |
| `/profile` | Yes | — | User profile |
| `/dashboard` | Yes | ORGANIZER | Overview + revenue |
| `/dashboard/events/:id` | Yes | ORGANIZER | Event stats + attendees |
| `/admin` | Yes | ADMIN | Platform stats |
| `/admin/users` | Yes | ADMIN | User list |
| `/admin/users/:id` | Yes | ADMIN | User detail + block |
| `/admin/orders` | Yes | ADMIN | Orders + fraud scores |
| `/admin/fraud` | Yes | ADMIN | Fraud logs |
| `/admin/organizer-applications` | Yes | ADMIN | Review organizer applications |
| `/admin/alerts` | Yes | ADMIN | Alert management |
| `/become-organizer` | Yes | BUYER | Submit organizer application |

---

## API Client (`src/lib/api-client.ts`)

### Configuration
- Base URL: `process.env.NEXT_PUBLIC_API_URL` (default `http://localhost:8080`)
- Auto-attaches `Authorization: Bearer <token>` from `localStorage`
- Auto-attaches `X-Device-Fingerprint` from `sessionStorage` key `device_fp`
- On 401 response: clears localStorage (`token`, `user`), redirects to `/login`

### APIError Class
```typescript
class APIError extends Error {
  status: number;
  data: unknown;
}
```

### Namespaced Methods
```typescript
api.health()

api.auth.register(data: { name, email, cpf, password })
api.auth.login(data: { email, password }) → { token, user }
api.auth.logout()
api.auth.refresh() → { token, user }

api.events.list(params?: { page, limit, category, city, search }) → { events, total, page, limit }
api.events.get(id) → Event
api.events.create(data) → Event
api.events.update(id, data) → Event
api.events.delete(id)

api.orders.create(data: { event_id, quantity }) → Order
api.orders.listMy() → Order[]
api.orders.get(id) → Order
api.orders.cancel(id) → Order

api.tickets.listMy() → Ticket[]
api.tickets.get(id) → Ticket

api.payments.createPreference(orderId) → { id, init_point }

api.dashboard.myEvents() → Event[]
api.dashboard.eventStats(eventId) → stats
api.dashboard.attendees(eventId) → Attendee[]
api.dashboard.revenue() → revenue

api.organizerApplications.submit(data) → { application, message }
api.organizerApplications.getMine() → { application }

api.admin.listUsers(params?) → AdminUser[]
api.admin.getUser(id) → AdminUser
api.admin.blockUser(id, data: { reason })
api.admin.unblockUser(id)
api.admin.fraudLogs(params?) → FraudLog[]
api.admin.stats() → AdminStats
api.admin.orders(params?) → AdminOrder[]
api.admin.alerts(params?) → Alert[]
api.admin.acknowledgeAlert(id)
api.admin.unacknowledgedCount() → { count }
api.admin.listOrganizerApplications(params?) → { applications, total }
api.admin.approveApplication(id) → { message }
api.admin.rejectApplication(id, reason) → { message }
```

---

## TypeScript Types

```typescript
interface User {
  id: string; name: string; email: string; cpf?: string;
  role: 'BUYER' | 'ORGANIZER' | 'ADMIN';
  trust_score: number; is_blocked: boolean; created_at: string;
}

interface Event {
  id: string; name: string; description: string; venue: string;
  city: string; state: string;
  category: 'SHOW' | 'TEATRO' | 'ESPORTES' | 'FESTAS' | 'CONFERENCIA' | 'WORKSHOP' | 'OUTRO';
  event_date: string; total_tickets: number; available_tickets: number;
  price: number; image_url?: string; is_active: boolean;
  organizer_id: string; created_at: string;
}

interface Order {
  id: string; event_id: string; user_id: string;
  quantity: number; amount: number;
  status: 'PENDING' | 'PROCESSING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'REFUNDED' | 'CHARGEBACK';
  created_at: string; event?: Event;
}

interface Ticket {
  id: string; order_id: string; event_id: string; user_id: string;
  code: string; is_used: boolean; used_at?: string;
  created_at: string; event?: Event;
}

interface AdminStats {
  total_users: number; total_events: number; total_orders: number;
  total_tickets: number; total_revenue: number;
}

interface FraudLog {
  id: string; order_id?: string; user_id?: string;
  risk_level: string; score: number; reason: string;
  blocked: boolean; created_at: string;
}

interface Alert {
  id: string; type: string; severity: string;
  title: string; message: string; metadata: object;
  acknowledged: boolean; created_at: string;
}

interface OrganizerApplication {
  id: string; user_id: string; phone: string; description: string;
  social_media_url?: string; website_url?: string;
  city: string; state: string; categories: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejection_reason?: string; reviewed_by?: string; reviewed_at?: string;
  created_at: string; updated_at: string;
  user_name?: string; user_email?: string;
}

interface Attendee {
  ticket_id: string; code: string; is_used: boolean;
  used_at?: string; name: string; email: string;
}
```

---

## AuthContext (`src/contexts/AuthContext.tsx`)

```typescript
interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
}
```

- Initializes from `localStorage` on mount
- Calls `getFingerprint()` on mount (stores in `sessionStorage`)
- `login()`: saves token + user to localStorage, updates state
- `logout()`: calls `api.auth.logout()` (fire-and-forget), clears storage + state
- `useAuth()` hook: throws if used outside `<AuthProvider>`
- Login redirect: ORGANIZER → `/dashboard`, ADMIN → `/admin`, BUYER → `/events`

---

## Utilities (`src/lib/utils.ts`)

- `isValidEmail(email)` — regex validation
- `isValidPassword(password)` — min 8 chars, uppercase, lowercase, digit
- `isValidCPF(cpf)` — strips non-digits, validates mod-11 checksum, rejects all-same-digit
- `formatCPF(cpf)` — formats as `XXX.XXX.XXX-XX`

---

## Device Fingerprint

- `src/lib/fingerprint.ts` — FingerprintJS `load()` → `get()` → `visitorId`
- `src/hooks/useFingerprint.ts` — hook that calls `getFingerprint()` on mount
- Stored in `sessionStorage` as `device_fp`
- Sent as `X-Device-Fingerprint` header on every API request

---

## Dependencies

| Package | Version | Purpose |
|---|---|---|
| next | 16.1.6 | Framework |
| react | 19.2.3 | UI library |
| tailwindcss | ^4 | Styling |
| @fingerprintjs/fingerprintjs | ^5.0.1 | Device fingerprinting |
| date-fns | ^4.1.0 | Date formatting |
| vitest | ^4.0.18 | Test runner |
| @testing-library/react | ^16.3.2 | Testing |
| msw | ^2.12.10 | API mocking |

---

## Testing

- **Config:** `vitest.config.ts` — jsdom environment, globals: true, setup: `src/__tests__/setup.ts`
- **Tests:** `src/__tests__/lib/utils.test.ts` — CPF, email, password validation
- **Run:** `npx vitest run` (once) or `npx vitest` (watch)

---

## Commands

```bash
npm run dev      # Dev server on :3000
npm run build    # Production build
npm run lint     # ESLint
npx vitest run   # Run tests
```

---

## Critical Gotchas

1. **All user-facing text must be in pt-BR**
2. **`useSearchParams()` requires `<Suspense>` wrapper** (Next.js 16 requirement)
3. **`X-Device-Fingerprint` header** — must be in backend CORS AllowHeaders
4. **On 401** — api-client auto-clears auth and redirects, don't handle separately
5. **Path alias** — always use `@/` imports (maps to `src/`)
6. **Payment pages** read `order_id` from URL search params
