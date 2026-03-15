# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Ticketify is a Brazilian online ticket sales platform (pt-BR locale) with a **separated frontend/backend architecture**:

- **Frontend (`/frontend/`):** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Backend (`/backend/`):** Go (Gin framework), PostgreSQL (raw SQL via sqlc), Redis, MercadoPago payments
- **Mobile (`/mobile/`):** React Native (Expo 55, expo-router), TypeScript, NativeWind v4 (Tailwind)

## Commands

### Frontend (`frontend/`)
- `npm run dev` — Start Next.js dev server (port 3000)
- `npm run build` — Production build
- `npm run lint` — ESLint

### Backend (`backend/`)
- `air` — Start Go dev server with hot reload (port 8080)
- `go run ./cmd/server` — Start Go server directly
- `go build ./cmd/server` — Build binary
- `docker-compose up -d` — Start PostgreSQL + Redis containers
- `docker-compose down` — Stop containers
- `migrate -path migrations -database "$DATABASE_URL" up` — Run database migrations
- `migrate -path migrations -database "$DATABASE_URL" down` — Rollback migrations

### Mobile (`mobile/`)
- `npx expo start` — Start Expo dev server (press `a` for Android emulator)
- `npx expo start --android` — Start and open on Android directly
- `npx expo export --platform android` — Test production bundle

## Architecture

### Frontend (Next.js)
- **App Router** with `frontend/src/` directory. Path alias `@/*` maps to `./src/*`.
- `frontend/src/app/(auth)/` — Login and register pages
- `frontend/src/app/events/` — Event browsing
- `frontend/src/components/` — Reusable UI components (Button, Card, Input, Navbar, Footer)
- `frontend/src/components/forms/` — LoginForm, RegisterForm (call Go API via `NEXT_PUBLIC_API_URL`)
- `frontend/src/lib/api-client.ts` — Typed HTTP client for Go API communication
- `frontend/src/lib/utils.ts` — Client-side validation (CPF, email, password)

### Backend (Go)
- `backend/cmd/server/main.go` — Entry point, Gin router setup, CORS config
- `backend/internal/domain/` — Domain models (user, event, order, ticket, application)
- `backend/internal/handler/` — HTTP handlers
- `backend/internal/repository/postgres/` — Database queries
- `backend/internal/repository/redis/` — Redis cache/rate limiting
- `backend/internal/middleware/` — Auth, fraud-check, rate-limit middleware
- `backend/internal/fraud/` — Fraud detection logic
- `backend/internal/payment/` — MercadoPago integration
- `backend/migrations/` — SQL migration files (golang-migrate)

### Mobile (React Native / Expo)
- **expo-router** file-based routing in `mobile/app/`. Path alias `@/*` maps to `./src/*`.
- `mobile/app/(auth)/` — Login and register screens
- `mobile/app/(tabs)/` — Bottom tab navigator (Events list, Profile)
- `mobile/app/events/[id].tsx` — Event detail screen
- `mobile/src/lib/api-client.ts` — Ported from frontend (SecureStore, `10.0.2.2:8080` for Android emulator)
- `mobile/src/contexts/AuthContext.tsx` — SecureStore-based auth with route protection
- `mobile/src/contexts/ToastContext.tsx` — Animated toast notifications
- `mobile/src/components/` — UI components (Button, Input, Skeleton, EventCard)
- NativeWind v4 for Tailwind-style styling in React Native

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
- **Mobile tasks** (React Native screens, expo-router, NativeWind): see `mobile/` structure in this file + memory file `project_mobile_app.md`
