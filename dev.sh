#!/bin/bash
# Ticketify - Dev environment launcher
# Usage: ./dev.sh [command]
#
# Commands:
#   start    - Start Docker + migrations + backend + frontend (default)
#   stop     - Stop all services
#   restart  - Stop then start
#   db       - Start only Docker (Postgres + Redis)
#   migrate  - Run database migrations
#   backend  - Start only the Go backend (air)
#   frontend - Start only the Next.js frontend
#   test     - Run all tests (backend + frontend)
#   build    - Build both backend and frontend
#   status   - Show running services
#   seed     - Seed database with sample data (users, events, orders, tickets)
#   pay      - Simulate payment for an order: ./dev.sh pay <order_id> [status]
#              status: approved/confirmed (default), rejected, pending, refunded, charged_back

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
API_DIR="$PROJECT_DIR/backend"
DB_URL="postgres://postgres:postgres@localhost:5433/ticketify_dev?sslmode=disable"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[ticketify]${NC} $1"; }
warn()  { echo -e "${YELLOW}[ticketify]${NC} $1"; }
error() { echo -e "${RED}[ticketify]${NC} $1"; }

cmd_db() {
  info "Starting Docker containers (Postgres + Redis)..."
  cd "$API_DIR" && docker-compose up -d
  info "Waiting for Postgres..."
  sleep 2
  info "Docker containers ready."
}

cmd_migrate() {
  info "Running migrations..."
  migrate -path "$API_DIR/migrations" -database "$DB_URL" up
  info "Migrations complete."
}

cmd_backend() {
  info "Starting Go backend (air) on :8080..."
  cd "$API_DIR" && air
}

cmd_frontend() {
  info "Starting Next.js frontend on :3000..."
  cd "$PROJECT_DIR/frontend" && npm run dev
}

cmd_start() {
  cmd_db
  cmd_migrate

  info "Starting backend..."
  cd "$API_DIR" && air &
  BACKEND_PID=$!

  sleep 3
  info "Starting frontend..."
  cd "$PROJECT_DIR/frontend" && npm run dev &
  FRONTEND_PID=$!

  info "============================================"
  info "  Ticketify is running!"
  info "  Frontend: http://localhost:3000"
  info "  Backend:  http://localhost:8080"
  info "  API docs: http://localhost:8080/health"
  info "============================================"
  info "Press Ctrl+C to stop all services."

  trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
  wait
}

cmd_stop() {
  warn "Stopping services..."
  for PORT in 8080 3000; do
    PID=$(netstat -ano 2>/dev/null | grep ":${PORT}.*LISTENING" | awk '{print $5}' | head -1)
    if [ -n "$PID" ] && [ "$PID" != "0" ]; then
      MSYS_NO_PATHCONV=1 taskkill /PID "$PID" /F 2>/dev/null && info "Killed process $PID on port $PORT" || true
    fi
  done
  info "Services stopped."
}

cmd_restart() {
  cmd_stop
  sleep 1
  cmd_start
}

cmd_test() {
  info "Running backend tests..."
  cd "$API_DIR" && go test ./... -v 2>&1 || true
  info "Running frontend tests..."
  cd "$PROJECT_DIR/frontend" && npx vitest run 2>&1 || true
  info "Tests complete."
}

cmd_build() {
  info "Building backend..."
  cd "$API_DIR" && go build ./cmd/server
  info "Building frontend..."
  cd "$PROJECT_DIR/frontend" && npm run build
  info "Build complete."
}

cmd_pay() {
  local ORDER_ID="$1"
  local STATUS="${2:-approved}"

  # Accept "confirmed" as synonym for "approved" (MercadoPago webhook uses "approved")
  if [ "$STATUS" = "confirmed" ]; then
    STATUS="approved"
  fi

  if [ -z "$ORDER_ID" ]; then
    error "Usage: ./dev.sh pay <order_id> [status]"
    echo "  Statuses: approved/confirmed (default), rejected, pending, refunded, charged_back"
    exit 1
  fi

  info "Simulating '$STATUS' payment for order $ORDER_ID..."
  RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    "http://localhost:8080/v1/payments/webhook?external_reference=${ORDER_ID}&status=${STATUS}" \
    -H "Content-Type: application/json" \
    -d "{\"action\":\"payment.created\",\"data\":{\"id\":\"${ORDER_ID}\"}}")

  HTTP_CODE=$(echo "$RESPONSE" | tail -1)
  BODY=$(echo "$RESPONSE" | head -1)

  if [ "$HTTP_CODE" = "200" ]; then
    info "Payment simulated successfully! Order $ORDER_ID -> $STATUS"
  else
    error "Failed (HTTP $HTTP_CODE): $BODY"
  fi
}

cmd_seed() {
  info "Seeding database..."
  bash "$PROJECT_DIR/seed.sh"
}

cmd_status() {
  echo ""
  info "Service Status:"
  echo "  Docker:"
  docker ps --format "    {{.Names}}: {{.Status}}" --filter "name=ticketify" 2>/dev/null || echo "    Not running"
  echo ""
  echo "  Backend (port 8080):"
  curl -s http://localhost:8080/health 2>/dev/null && echo "" || echo "    Not running"
  echo ""
  echo "  Frontend (port 3000):"
  curl -s -o /dev/null -w "    HTTP %{http_code}" http://localhost:3000 2>/dev/null && echo "" || echo "    Not running"
  echo ""
}

# Default command
COMMAND="${1:-status}"

case "$COMMAND" in
  start)    cmd_start ;;
  stop)     cmd_stop ;;
  restart)  cmd_restart ;;
  db)       cmd_db ;;
  migrate)  cmd_migrate ;;
  backend)  cmd_backend ;;
  frontend) cmd_frontend ;;
  test)     cmd_test ;;
  build)    cmd_build ;;
  status)   cmd_status ;;
  pay)      cmd_pay "$2" "$3" ;;
  seed)     cmd_seed ;;
  *)
    error "Unknown command: $COMMAND"
    echo "Usage: ./dev.sh [start|stop|restart|db|migrate|backend|frontend|test|build|status|seed|pay]"
    exit 1
    ;;
esac
