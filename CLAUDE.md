# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Ticketify is a Brazilian online ticket sales platform (pt-BR locale) with a **separated frontend/backend architecture**:

- **Frontend (root `/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Backend (`/ticketify-api/`):** Go (Gin framework), PostgreSQL (raw SQL via sqlc), Redis, MercadoPago payments

## Commands

### Frontend (root directory)
- `npm run dev` — Start Next.js dev server (port 3000)
- `npm run build` — Production build
- `npm run lint` — ESLint

### Backend (`ticketify-api/`)
- `air` — Start Go dev server with hot reload (port 8080)
- `go run ./cmd/server` — Start Go server directly
- `go build ./cmd/server` — Build binary
- `docker-compose up -d` — Start PostgreSQL + Redis containers
- `docker-compose down` — Stop containers
- `migrate -path migrations -database "$DATABASE_URL" up` — Run database migrations
- `migrate -path migrations -database "$DATABASE_URL" down` — Rollback migrations

## Architecture

### Frontend (Next.js)
- **App Router** with `src/` directory. Path alias `@/*` maps to `./src/*`.
- `src/app/(auth)/` — Login and register pages
- `src/app/events/` — Event browsing
- `src/components/` — Reusable UI components (Button, Card, Input, Navbar, Footer)
- `src/components/forms/` — LoginForm, RegisterForm (call Go API via `NEXT_PUBLIC_API_URL`)
- `src/lib/api-client.ts` — Typed HTTP client for Go API communication
- `src/lib/utils.ts` — Client-side validation (CPF, email, password)

### Backend (Go)
- `cmd/server/main.go` — Entry point, Gin router setup, CORS config
- `internal/domain/` — Domain models (user, event, order, ticket)
- `internal/handler/` — HTTP handlers
- `internal/repository/postgres/` — Database queries
- `internal/repository/redis/` — Redis cache/rate limiting
- `internal/middleware/` — Auth, fraud-check, rate-limit middleware
- `internal/fraud/` — Fraud detection logic
- `internal/payment/` — MercadoPago integration
- `migrations/` — SQL migration files (golang-migrate)

### Key integrations
- **Payments:** MercadoPago (Go SDK)
- **Database:** PostgreSQL 16 via pgx driver
- **Cache/Rate limiting:** Redis 7
- **Auth:** JWT (golang-jwt)

## Conventions

- All user-facing text is in Brazilian Portuguese (pt-BR)
- UUIDs for all database primary keys
- Frontend communicates with backend exclusively via REST API (`NEXT_PUBLIC_API_URL`)
- API routes are versioned under `/v1/`

## Agent Context Files

Detailed context documents for AI agents are in `docs/agent-context/`. **Read the relevant file before starting any task:**

- **Full-stack tasks** (cross-cutting, new entities end-to-end): read `docs/agent-context/fullstack.md`
- **Frontend-only tasks** (pages, components, styling, API client): read `docs/agent-context/frontend.md`
- **Backend-only tasks** (handlers, middleware, services, Go code): read `docs/agent-context/backend.md`
- **Database tasks** (migrations, schema, queries, indexes): read `docs/agent-context/database.md`
