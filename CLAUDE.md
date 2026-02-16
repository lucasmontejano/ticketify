# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Ticketify is a Brazilian online ticket sales platform (pt-BR locale) built with Next.js 16 (App Router), React 19, TypeScript, Prisma 6 with PostgreSQL, and Tailwind CSS 4. Payments are processed via MercadoPago.

## Commands

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — ESLint (next/core-web-vitals + typescript configs)
- `npx prisma generate` — Regenerate Prisma client after schema changes
- `npx prisma migrate dev` — Create and apply database migrations
- `npx prisma db push` — Push schema changes without migrations (dev only)

## Architecture

**Next.js App Router** with `src/` directory. Path alias `@/*` maps to `./src/*`.

**Route groups:**
- `src/app/(auth)/` — Login and register pages
- `src/app/api/auth/` — Auth API routes (login, register) using bcryptjs for password hashing
- `src/app/events/` — Event browsing

**Key libraries and integrations:**
- `src/lib/prisma.ts` — Singleton PrismaClient (global caching in dev to avoid hot-reload connection exhaustion)
- `src/lib/mercadopago/` — MercadoPago payment client, payment handler, webhook validator
- `src/lib/security/` — Encryption (crypto-js), fraud detection, rate limiting (Upstash Redis + ratelimit), input validation (zod)
- `src/lib/monitoring/` — Logging and alerts (Sentry integration via `@sentry/nextjs`)
- `src/middleware/` — Auth, fraud-check, and rate-limit middleware
- `src/types/payment.ts` — Payment-related TypeScript types

**Data model** (Prisma, `prisma/schema.prisma`):
- User (roles: BUYER, ORGANIZER, ADMIN) → Event (organizer) → TicketType → Ticket (with QR code)
- Order links User to Event with payment status tracking (PENDING → APPROVED/REJECTED/REFUNDED)

**UI:** Reusable components in `src/components/ui/` (Button, Card, Input) and layout components (Navbar, Footer). Uses Inter font.

## Conventions

- All user-facing text is in Brazilian Portuguese (pt-BR)
- UUIDs for all database primary keys
- Validation utilities in `src/lib/utils.ts` include CPF validation/formatting (Brazilian tax ID)
