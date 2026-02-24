#!/bin/bash
# Ticketify - Database seed script
# Populates development database with sample data
# Usage: ./seed.sh  or  ./dev.sh seed

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[seed]${NC} $1"; }
warn()  { echo -e "${YELLOW}[seed]${NC} $1"; }
error() { echo -e "${RED}[seed]${NC} $1"; }

# Check if Postgres container is running
if ! docker ps --format '{{.Names}}' | grep -q ticketify_postgres; then
  error "Postgres container is not running. Start it with: ./dev.sh db"
  exit 1
fi

info "Seeding database..."

docker exec -i ticketify_postgres psql -U postgres -d ticketify_dev -v ON_ERROR_STOP=1 <<'SQL'

BEGIN;

-- ============================================================
-- USERS (3): admin, organizer, buyer
-- ============================================================
INSERT INTO users (id, email, name, password_hash, cpf, role, email_verified, trust_score, created_at, updated_at)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'admin@ticketify.com.br', 'Admin Ticketify', '$2a$12$cfeAcj3kajJThCGlJX/fU.5cz39lO1ituBL8OhxCAuxovvoZV9lI6', '11144477735', 'ADMIN', true, 95.0, NOW(), NOW()),
  ('a0000000-0000-0000-0000-000000000002', 'organizador@email.com', 'Maria Organizadora', '$2a$12$cfeAcj3kajJThCGlJX/fU.5cz39lO1ituBL8OhxCAuxovvoZV9lI6', '52998224725', 'ORGANIZER', true, 80.0, NOW(), NOW()),
  ('a0000000-0000-0000-0000-000000000003', 'comprador@email.com', 'João Comprador', '$2a$12$cfeAcj3kajJThCGlJX/fU.5cz39lO1ituBL8OhxCAuxovvoZV9lI6', '39053344705', 'BUYER', true, 70.0, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- EVENTS (5): various categories, future dates
-- ============================================================
INSERT INTO events (id, name, description, venue, event_date, total_tickets, available_tickets, price, is_active, organizer_id, category, city, state, created_at, updated_at)
VALUES
  ('e0000000-0000-0000-0000-000000000001',
   'Rock in Ticketify 2026',
   'O maior festival de rock do Brasil! Três dias de música com as melhores bandas nacionais e internacionais.',
   'Parque Olímpico',
   '2026-06-15 20:00:00-03',
   5000, 4994, 250.00, true,
   'a0000000-0000-0000-0000-000000000002', 'SHOW', 'Rio de Janeiro', 'RJ', NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000002',
   'O Fantasma da Ópera',
   'O clássico musical em uma produção brasileira inesquecível. Elenco premiado e cenários deslumbrantes.',
   'Teatro Municipal',
   '2026-07-20 19:30:00-03',
   800, 798, 180.00, true,
   'a0000000-0000-0000-0000-000000000002', 'TEATRO', 'São Paulo', 'SP', NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000003',
   'Flamengo x Palmeiras - Brasileirão',
   'O clássico do futebol brasileiro! Rodada decisiva do Campeonato Brasileiro Série A 2026.',
   'Maracanã',
   '2026-08-10 16:00:00-03',
   60000, 59998, 120.00, true,
   'a0000000-0000-0000-0000-000000000002', 'ESPORTES', 'Rio de Janeiro', 'RJ', NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000004',
   'Carnaval Fora de Época',
   'Bloco de carnaval com os maiores hits do axé e funk! Open bar e muita diversão.',
   'Espaço das Américas',
   '2026-09-05 22:00:00-03',
   3000, 3000, 95.00, true,
   'a0000000-0000-0000-0000-000000000002', 'FESTAS', 'São Paulo', 'SP', NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000005',
   'Tech Summit Brasil 2026',
   'Conferência de tecnologia com palestrantes internacionais. IA, Cloud, DevOps e muito mais.',
   'Centro de Convenções',
   '2026-10-12 09:00:00-03',
   1500, 1500, 350.00, true,
   'a0000000-0000-0000-0000-000000000002', 'CONFERENCIA', 'Belo Horizonte', 'MG', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- TICKET TYPES (5): one per event
-- ============================================================
INSERT INTO ticket_types (id, event_id, name, description, price, total_quantity, available_quantity, is_active, sort_order, created_at, updated_at)
VALUES
  ('b0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001',
   'Pista', 'Acesso à área de pista', 250.00, 5000, 4994, true, 1, NOW(), NOW()),

  ('b0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002',
   'Plateia', 'Assento na plateia', 180.00, 800, 798, true, 1, NOW(), NOW()),

  ('b0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000003',
   'Arquibancada', 'Assento na arquibancada', 120.00, 60000, 59998, true, 1, NOW(), NOW()),

  ('b0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000004',
   'Ingresso', 'Entrada geral com open bar', 95.00, 3000, 3000, true, 1, NOW(), NOW()),

  ('b0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000005',
   'Full Pass', 'Acesso completo a todas as palestras', 350.00, 1500, 1500, true, 1, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- ORDERS (3): buyer purchased from 3 events, CONFIRMED
-- ============================================================
INSERT INTO orders (id, user_id, event_id, ticket_type_id, quantity, amount, currency, status, buyer_ip, created_at, updated_at)
VALUES
  ('d0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
   2, 500.00, 'BRL', 'CONFIRMED', '127.0.0.1', NOW(), NOW()),

  ('d0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002',
   2, 360.00, 'BRL', 'CONFIRMED', '127.0.0.1', NOW(), NOW()),

  ('d0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000003',
   2, 240.00, 'BRL', 'CONFIRMED', '127.0.0.1', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- TICKETS (6): 2 per order
-- ============================================================
INSERT INTO tickets (id, order_id, event_id, user_id, ticket_type_id, code, is_used, original_user_id, created_at)
VALUES
  ('c0000000-0000-0000-0000-000000000001',
   'd0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001',
   'ROCK2026-001', false, 'a0000000-0000-0000-0000-000000000003', NOW()),

  ('c0000000-0000-0000-0000-000000000002',
   'd0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001',
   'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001',
   'ROCK2026-002', false, 'a0000000-0000-0000-0000-000000000003', NOW()),

  ('c0000000-0000-0000-0000-000000000003',
   'd0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002',
   'OPERA2026-001', false, 'a0000000-0000-0000-0000-000000000003', NOW()),

  ('c0000000-0000-0000-0000-000000000004',
   'd0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002',
   'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002',
   'OPERA2026-002', false, 'a0000000-0000-0000-0000-000000000003', NOW()),

  ('c0000000-0000-0000-0000-000000000005',
   'd0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000003',
   'FLAPAM2026-001', false, 'a0000000-0000-0000-0000-000000000003', NOW()),

  ('c0000000-0000-0000-0000-000000000006',
   'd0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000003',
   'a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000003',
   'FLAPAM2026-002', false, 'a0000000-0000-0000-0000-000000000003', NOW())
ON CONFLICT (id) DO NOTHING;

COMMIT;

SQL

if [ $? -eq 0 ]; then
  echo ""
  info "Database seeded successfully!"
  echo ""
  info "Users:"
  echo "  Admin:       admin@ticketify.com.br / Senha123"
  echo "  Organizador: organizador@email.com  / Senha123"
  echo "  Comprador:   comprador@email.com    / Senha123"
  echo ""
  info "Data created:"
  echo "  3 users (admin, organizer, buyer)"
  echo "  5 events (SHOW, TEATRO, ESPORTES, FESTAS, CONFERENCIA)"
  echo "  5 ticket types (one per event)"
  echo "  3 orders (buyer, CONFIRMED status)"
  echo "  6 tickets (2 per order)"
else
  error "Seed failed! Check errors above."
  exit 1
fi
