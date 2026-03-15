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
-- EVENTS (10): various categories, future dates, with banners
-- ============================================================
INSERT INTO events (id, name, description, venue, event_date, total_tickets, available_tickets, price, is_active, organizer_id, category, city, state, image_url, created_at, updated_at)
VALUES
  ('e0000000-0000-0000-0000-000000000001',
   'Rock in Ticketify 2026',
   'Prepare-se para o maior festival de rock do Brasil! Três dias inesquecíveis de pura energia com as melhores bandas nacionais e internacionais no palco.

O line-up deste ano conta com mais de 30 atrações distribuídas em 3 palcos simultâneos. Além dos shows, o festival terá praça de alimentação gourmet, área de convivência, espaço instagramável e ativações de marcas parceiras.

Portões abrem às 14h. Classificação etária: 16 anos. É permitida a entrada com cadeira de praia e canga. Proibida a entrada com alimentos e bebidas de fora.',
   'Parque Olímpico',
   '2026-06-15 20:00:00-03',
   5000, 4994, 250.00, true,
   'a0000000-0000-0000-0000-000000000002', 'SHOW', 'Rio de Janeiro', 'RJ',
   'https://picsum.photos/seed/rock2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000002',
   'O Fantasma da Ópera',
   'O clássico musical da Broadway chega ao Brasil em uma produção grandiosa e emocionante, com elenco 100% brasileiro e cenários que vão tirar seu fôlego.

A história do misterioso Fantasma que habita os subterrâneos da Ópera de Paris ganha vida com efeitos especiais de última geração, figurinos importados e uma orquestra ao vivo com 30 músicos.

Duração: 2h30 com intervalo de 20 minutos. Classificação livre. Estacionamento conveniado ao lado do teatro com desconto de 50% mediante apresentação do ingresso.',
   'Teatro Municipal',
   '2026-07-20 19:30:00-03',
   800, 798, 180.00, true,
   'a0000000-0000-0000-0000-000000000002', 'TEATRO', 'São Paulo', 'SP',
   'https://picsum.photos/seed/opera2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000003',
   'Flamengo x Palmeiras - Brasileirão',
   'O maior clássico do futebol brasileiro! Rodada decisiva do Campeonato Brasileiro Série A 2026 com transmissão ao vivo para todo o país.

Maracanã lotado com a torcida mais apaixonada do Brasil. Chegue cedo para aproveitar a festa nas arquibancadas. Portões abrem 3 horas antes da partida.

Pontos de alimentação espalhados por todo o estádio. Proibida a entrada com objetos cortantes, garrafas de vidro e fogos de artifício. Documento com foto obrigatório na entrada.',
   'Maracanã',
   '2026-08-10 16:00:00-03',
   60000, 59998, 120.00, true,
   'a0000000-0000-0000-0000-000000000002', 'ESPORTES', 'Rio de Janeiro', 'RJ',
   'https://picsum.photos/seed/futebol2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000004',
   'Carnaval Fora de Época',
   'Não precisa esperar fevereiro para cair na folia! O maior bloco de carnaval fora de época de São Paulo traz os hits que fizeram história no axé, funk e sertanejo.

Open bar premium incluso no ingresso: cerveja, vodka, gin tônica e drinks especiais. Abadá exclusivo entregue na entrada.

DJs convidados animam a pista nos intervalos. Espaço com capacidade para 3.000 pessoas, som profissional e iluminação de tirar o fôlego. Evento para maiores de 18 anos. Documento com foto obrigatório.',
   'Espaço das Américas',
   '2026-09-05 22:00:00-03',
   3000, 3000, 95.00, true,
   'a0000000-0000-0000-0000-000000000002', 'FESTAS', 'São Paulo', 'SP',
   'https://picsum.photos/seed/carnaval2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000005',
   'Tech Summit Brasil 2026',
   'A maior conferência de tecnologia do Brasil reúne mais de 50 palestrantes nacionais e internacionais para discutir o futuro da tecnologia.

Trilhas temáticas: Inteligência Artificial, Cloud Computing, DevOps, Cibersegurança, Blockchain e Startups. Networking lounge com café e snacks durante todo o evento.

Inclui acesso a todos os workshops hands-on, certificado digital de participação e gravação das palestras por 90 dias. Wi-Fi de alta velocidade disponível em todo o centro de convenções.',
   'Centro de Convenções',
   '2026-10-12 09:00:00-03',
   1500, 1500, 350.00, true,
   'a0000000-0000-0000-0000-000000000002', 'CONFERENCIA', 'Belo Horizonte', 'MG',
   'https://picsum.photos/seed/techsummit2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000006',
   'Festival Sabores do Brasil',
   'Uma celebração da gastronomia brasileira reunindo os melhores chefs do país em um único lugar! Mais de 40 estandes com pratos típicos de todas as regiões.

Degustações guiadas com sommeliers de cerveja artesanal e vinhos nacionais. Aulas-show ao vivo com chefs renomados. Espaço kids com atividades culinárias para crianças.

Música ao vivo com MPB e samba de raiz para embalar a experiência. Traga sua família e amigos para um dia inesquecível de sabores e cultura.',
   'Parque Villa-Lobos',
   '2026-07-05 11:00:00-03',
   2000, 2000, 65.00, true,
   'a0000000-0000-0000-0000-000000000002', 'GASTRONOMIA', 'São Paulo', 'SP',
   'https://picsum.photos/seed/gastronomia2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000007',
   'Stand-Up Comedy Night - Especial',
   'Uma noite de muitas risadas com os maiores comediantes do Brasil! Line-up surpresa com 5 humoristas consagrados e 2 revelações do stand-up nacional.

Cada humorista apresenta 20 minutos de material inédito. MC da noite garante a energia entre as apresentações.

Bar com drinks especiais e petiscos disponíveis durante todo o show. Chegue cedo para garantir os melhores lugares — assentos não numerados. Classificação: 16 anos.',
   'Casa de Comédia',
   '2026-06-28 21:00:00-03',
   400, 400, 80.00, true,
   'a0000000-0000-0000-0000-000000000002', 'STAND_UP', 'Curitiba', 'PR',
   'https://picsum.photos/seed/standup2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000008',
   'Feira de Arte Contemporânea',
   'A maior exposição de arte contemporânea do sul do Brasil traz obras de mais de 80 artistas emergentes e consagrados em um espaço de 5.000m².

Pinturas, esculturas, instalações interativas, arte digital e NFTs. Visite galerias temáticas com curadoria especial e participe de bate-papos com os artistas.

Visitas guiadas gratuitas a cada hora. Loja com prints e obras acessíveis disponíveis para compra. Café artístico no mezanino com vista para a exposição principal.',
   'Museu Oscar Niemeyer',
   '2026-08-01 10:00:00-03',
   1200, 1200, 45.00, true,
   'a0000000-0000-0000-0000-000000000002', 'EXPOSICAO', 'Curitiba', 'PR',
   'https://picsum.photos/seed/arte2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000009',
   'Summer Music Festival',
   'Dois dias de festival ao ar livre com o melhor do pop, eletrônico e indie nacional! Mais de 20 artistas em 2 palcos à beira-mar.

Sunset stage com DJs internacionais, main stage com os headliners mais aguardados do ano. Área lounge com espreguiçadeiras e bar exclusivo.

Food trucks com opções veganas e vegetarianas. Estacionamento gratuito. Camping disponível com reserva antecipada. Proibida a entrada de menores de 16 anos desacompanhados.',
   'Praia de Jurerê',
   '2026-12-20 15:00:00-03',
   8000, 8000, 320.00, true,
   'a0000000-0000-0000-0000-000000000002', 'FESTIVAL', 'Florianópolis', 'SC',
   'https://picsum.photos/seed/summerfest2026/1200/600',
   NOW(), NOW()),

  ('e0000000-0000-0000-0000-000000000010',
   'Workshop de Fotografia Urbana',
   'Aprenda técnicas avançadas de fotografia urbana com o fotógrafo premiado Ricardo Alves em um workshop imersivo de um dia inteiro.

Manhã: teoria sobre composição, iluminação natural e storytelling visual. Tarde: saída fotográfica pelas ruas do Pelourinho com orientação individual.

Inclui apostila digital, certificado de participação e acesso a grupo exclusivo de mentoria por 30 dias. Traga sua câmera (DSLR, mirrorless ou celular com bom sensor). Vagas limitadas a 30 participantes.',
   'Centro Cultural Pelourinho',
   '2026-09-20 08:30:00-03',
   30, 30, 290.00, true,
   'a0000000-0000-0000-0000-000000000002', 'WORKSHOP', 'Salvador', 'BA',
   'https://picsum.photos/seed/fotografia2026/1200/600',
   NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  venue = EXCLUDED.venue,
  event_date = EXCLUDED.event_date,
  total_tickets = EXCLUDED.total_tickets,
  price = EXCLUDED.price,
  category = EXCLUDED.category,
  city = EXCLUDED.city,
  state = EXCLUDED.state;

-- ============================================================
-- TICKET TYPES: multiple types per event
-- ============================================================
INSERT INTO ticket_types (id, event_id, name, description, price, total_quantity, available_quantity, is_active, sort_order, created_at, updated_at)
VALUES
  -- Rock in Ticketify
  ('b0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001',
   'Pista', 'Acesso à área de pista', 250.00, 3500, 3494, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000011', 'e0000000-0000-0000-0000-000000000001',
   'VIP', 'Área exclusiva com open bar e vista privilegiada', 550.00, 1000, 1000, true, 2, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000012', 'e0000000-0000-0000-0000-000000000001',
   'Camarote', 'Camarote privativo para até 10 pessoas', 4500.00, 500, 500, true, 3, NOW(), NOW()),

  -- Fantasma da Ópera
  ('b0000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-000000000002',
   'Plateia', 'Assento na plateia', 180.00, 500, 498, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000013', 'e0000000-0000-0000-0000-000000000002',
   'Balcão Nobre', 'Assento no balcão nobre com vista panorâmica', 280.00, 300, 300, true, 2, NOW(), NOW()),

  -- Flamengo x Palmeiras
  ('b0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000003',
   'Arquibancada', 'Assento na arquibancada', 120.00, 50000, 49998, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000014', 'e0000000-0000-0000-0000-000000000003',
   'Cadeira Numerada', 'Cadeira numerada com melhor visibilidade', 250.00, 10000, 10000, true, 2, NOW(), NOW()),

  -- Carnaval Fora de Época
  ('b0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000004',
   'Pista + Open Bar', 'Entrada geral com open bar premium', 95.00, 2500, 2500, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000015', 'e0000000-0000-0000-0000-000000000004',
   'Camarote VIP', 'Área VIP elevada com open bar premium e finger food', 220.00, 500, 500, true, 2, NOW(), NOW()),

  -- Tech Summit
  ('b0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000005',
   'Full Pass', 'Acesso completo a todas as palestras e workshops', 350.00, 1000, 1000, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000016', 'e0000000-0000-0000-0000-000000000005',
   'Executive', 'Full Pass + almoço executivo + networking exclusivo', 650.00, 500, 500, true, 2, NOW(), NOW()),

  -- Gastronomia
  ('b0000000-0000-0000-0000-000000000006', 'e0000000-0000-0000-0000-000000000006',
   'Entrada', 'Acesso ao festival e degustações livres', 65.00, 2000, 2000, true, 1, NOW(), NOW()),

  -- Stand-Up
  ('b0000000-0000-0000-0000-000000000007', 'e0000000-0000-0000-0000-000000000007',
   'Ingresso Único', 'Lugar não numerado — chegue cedo!', 80.00, 400, 400, true, 1, NOW(), NOW()),

  -- Exposição
  ('b0000000-0000-0000-0000-000000000008', 'e0000000-0000-0000-0000-000000000008',
   'Inteira', 'Entrada inteira', 45.00, 800, 800, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000017', 'e0000000-0000-0000-0000-000000000008',
   'Meia-Entrada', 'Estudantes e idosos (apresentar documento)', 22.50, 400, 400, true, 2, NOW(), NOW()),

  -- Summer Festival
  ('b0000000-0000-0000-0000-000000000009', 'e0000000-0000-0000-0000-000000000009',
   'Pista', 'Acesso geral aos 2 dias', 320.00, 6000, 6000, true, 1, NOW(), NOW()),
  ('b0000000-0000-0000-0000-000000000018', 'e0000000-0000-0000-0000-000000000009',
   'Lounge', 'Área lounge com espreguiçadeiras e bar exclusivo', 680.00, 2000, 2000, true, 2, NOW(), NOW()),

  -- Workshop Fotografia
  ('b0000000-0000-0000-0000-000000000010', 'e0000000-0000-0000-0000-000000000010',
   'Participante', 'Inclui apostila, certificado e mentoria 30 dias', 290.00, 30, 30, true, 1, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  total_quantity = EXCLUDED.total_quantity;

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

-- ============================================================
-- HIGH-RISK USERS (2): suspicious accounts for alert testing
-- ============================================================
INSERT INTO users (id, email, name, password_hash, cpf, role, email_verified, trust_score, fraud_flags, is_blocked, block_reason, last_login_ip, created_at, updated_at)
VALUES
  ('a0000000-0000-0000-0000-000000000004',
   'suspeito1@tempmail.com', 'Carlos Fraudador',
   '$2a$12$cfeAcj3kajJThCGlJX/fU.5cz39lO1ituBL8OhxCAuxovvoZV9lI6',
   '12345678909', 'BUYER', false, 8.50, 7, true,
   'Múltiplas tentativas de compra com cartões diferentes e alto score de fraude',
   '185.220.101.42', NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 hour'),

  ('a0000000-0000-0000-0000-000000000005',
   'golpista@guerrillamail.com', 'Roberto Chargebacker',
   '$2a$12$cfeAcj3kajJThCGlJX/fU.5cz39lO1ituBL8OhxCAuxovvoZV9lI6',
   '98765432100', 'BUYER', false, 12.00, 5, true,
   'Chargebacks recorrentes e padrão de abuso de estorno',
   '91.132.147.168', NOW() - INTERVAL '5 days', NOW() - INTERVAL '3 hours')
ON CONFLICT (id) DO UPDATE SET
  trust_score = EXCLUDED.trust_score,
  fraud_flags = EXCLUDED.fraud_flags,
  is_blocked = EXCLUDED.is_blocked,
  block_reason = EXCLUDED.block_reason;

-- ============================================================
-- FRAUDULENT ORDERS: rejected, chargebacks, refunds
-- ============================================================
INSERT INTO orders (id, user_id, event_id, ticket_type_id, quantity, amount, currency, status, buyer_ip, buyer_fingerprint, fraud_score, fraud_checks, is_high_risk, created_at, updated_at)
VALUES
  -- Rejected: bulk buy attempt by fraudster
  ('d0000000-0000-0000-0000-000000000010',
   'a0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000011',
   4, 2200.00, 'BRL', 'REJECTED', '185.220.101.42', 'fp_malicious_001',
   92.0, '{"checks": ["bulk_buy", "low_trust", "velocity_exceeded", "new_account"], "details": "4 VIP tickets, trust_score=8.5, 6 orders from same IP in 1h"}',
   true, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'),

  -- Rejected: stolen card attempt
  ('d0000000-0000-0000-0000-000000000011',
   'a0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000009', 'b0000000-0000-0000-0000-000000000018',
   4, 2720.00, 'BRL', 'REJECTED', '185.220.101.42', 'fp_malicious_001',
   88.0, '{"checks": ["low_trust", "multiple_events_same_ip", "velocity_exceeded"], "details": "Lounge tickets, repeat offender IP"}',
   true, NOW() - INTERVAL '2 days' + INTERVAL '5 minutes', NOW() - INTERVAL '2 days' + INTERVAL '5 minutes'),

  -- Chargeback: chargebacker bought and disputed
  ('d0000000-0000-0000-0000-000000000012',
   'a0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002',
   2, 360.00, 'BRL', 'CHARGEBACK', '91.132.147.168', 'fp_malicious_002',
   45.0, '{"checks": ["medium_trust"], "details": "Passed initial check, disputed after event"}',
   false, NOW() - INTERVAL '10 days', NOW() - INTERVAL '3 days'),

  -- Chargeback: another disputed order
  ('d0000000-0000-0000-0000-000000000013',
   'a0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001',
   4, 1000.00, 'BRL', 'CHARGEBACK', '91.132.147.168', 'fp_malicious_002',
   52.0, '{"checks": ["bulk_buy", "repeat_chargebacker"], "details": "Second chargeback from same user"}',
   true, NOW() - INTERVAL '8 days', NOW() - INTERVAL '2 days'),

  -- Refund: legitimate buyer requested refund
  ('d0000000-0000-0000-0000-000000000014',
   'a0000000-0000-0000-0000-000000000003', 'e0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000004',
   2, 190.00, 'BRL', 'REFUNDED', '127.0.0.1', 'fp_legit_001',
   5.0, '{"checks": [], "details": "Clean purchase, refund requested by buyer"}',
   false, NOW() - INTERVAL '7 days', NOW() - INTERVAL '4 days'),

  -- Refund: chargebacker got refunded before chargeback pattern was detected
  ('d0000000-0000-0000-0000-000000000015',
   'a0000000-0000-0000-0000-000000000005', 'e0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000003',
   2, 240.00, 'BRL', 'REFUNDED', '91.132.147.168', 'fp_malicious_002',
   38.0, '{"checks": ["medium_trust"], "details": "Refund processed before pattern detected"}',
   false, NOW() - INTERVAL '12 days', NOW() - INTERVAL '9 days'),

  -- Rejected: fraudster using different IP
  ('d0000000-0000-0000-0000-000000000016',
   'a0000000-0000-0000-0000-000000000004', 'e0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000016',
   4, 2600.00, 'BRL', 'REJECTED', '103.75.190.11', 'fp_malicious_001',
   85.0, '{"checks": ["low_trust", "blocked_fingerprint", "bulk_buy"], "details": "Same fingerprint as blocked user, different IP (VPN)"}',
   true, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- FRAUD LOGS: detailed fraud detection history
-- ============================================================
INSERT INTO fraud_logs (id, order_id, user_id, risk_level, score, reason, details, blocked, created_at)
VALUES
  -- Registration fraud: mass registration from TOR IP
  ('f0000000-0000-0000-0000-000000000001',
   NULL, 'a0000000-0000-0000-0000-000000000004',
   'CRITICAL', 80.0,
   'Múltiplos registros do mesmo IP em 1 hora',
   '{"ip": "185.220.101.42", "email": "suspeito1@tempmail.com", "action": "register", "registrations_from_ip": 6, "is_disposable_email": true}',
   true, NOW() - INTERVAL '2 days'),

  -- Registration fraud: disposable email
  ('f0000000-0000-0000-0000-000000000002',
   NULL, 'a0000000-0000-0000-0000-000000000005',
   'HIGH', 65.0,
   'E-mail descartável e IP suspeito',
   '{"ip": "91.132.147.168", "email": "golpista@guerrillamail.com", "action": "register", "is_disposable_email": true, "registrations_from_ip": 2}',
   false, NOW() - INTERVAL '12 days'),

  -- Login fraud: credential stuffing
  ('f0000000-0000-0000-0000-000000000003',
   NULL, 'a0000000-0000-0000-0000-000000000004',
   'CRITICAL', 90.0,
   'Tentativas excessivas de login — possível credential stuffing',
   '{"ip": "185.220.101.42", "action": "login", "failed_attempts": 23, "time_window": "1h", "targeted_emails": ["admin@ticketify.com.br", "organizador@email.com", "comprador@email.com"]}',
   true, NOW() - INTERVAL '2 days' + INTERVAL '30 minutes'),

  -- Purchase fraud: bulk buy rejected
  ('f0000000-0000-0000-0000-000000000004',
   'd0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000004',
   'CRITICAL', 92.0,
   'Compra em massa com baixo trust score e velocidade excessiva',
   '{"ip": "185.220.101.42", "action": "purchase", "event_id": "e0000000-0000-0000-0000-000000000001", "quantity": 4, "amount": 2200.00, "trust_score": 8.5, "orders_from_ip_1h": 6, "fingerprint": "fp_malicious_001"}',
   true, NOW() - INTERVAL '2 days'),

  -- Purchase fraud: repeat attempt
  ('f0000000-0000-0000-0000-000000000005',
   'd0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000004',
   'CRITICAL', 88.0,
   'Tentativa repetida de compra após rejeição',
   '{"ip": "185.220.101.42", "action": "purchase", "event_id": "e0000000-0000-0000-0000-000000000009", "quantity": 4, "amount": 2720.00, "trust_score": 8.5, "previous_rejections": 1, "fingerprint": "fp_malicious_001"}',
   true, NOW() - INTERVAL '2 days' + INTERVAL '5 minutes'),

  -- Chargeback log
  ('f0000000-0000-0000-0000-000000000006',
   'd0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000005',
   'CRITICAL', 95.0,
   'Chargeback recebido — compra disputada pelo portador do cartão',
   '{"ip": "91.132.147.168", "action": "chargeback", "event_id": "e0000000-0000-0000-0000-000000000002", "amount": 360.00, "original_order_date": "10 dias atrás", "dispute_reason": "Compra não reconhecida"}',
   false, NOW() - INTERVAL '3 days'),

  -- Second chargeback
  ('f0000000-0000-0000-0000-000000000007',
   'd0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000005',
   'CRITICAL', 98.0,
   'Segundo chargeback do mesmo usuário — padrão de abuso confirmado',
   '{"ip": "91.132.147.168", "action": "chargeback", "event_id": "e0000000-0000-0000-0000-000000000001", "amount": 1000.00, "total_chargebacks": 2, "total_chargeback_amount": 1360.00, "user_blocked": true}',
   true, NOW() - INTERVAL '2 days'),

  -- Refund log (legitimate)
  ('f0000000-0000-0000-0000-000000000008',
   'd0000000-0000-0000-0000-000000000014', 'a0000000-0000-0000-0000-000000000003',
   'LOW', 5.0,
   'Reembolso solicitado pelo comprador — motivo legítimo',
   '{"ip": "127.0.0.1", "action": "refund", "event_id": "e0000000-0000-0000-0000-000000000004", "amount": 190.00, "reason": "Conflito de agenda", "fingerprint": "fp_legit_001"}',
   false, NOW() - INTERVAL '4 days'),

  -- Refund log (before pattern detected)
  ('f0000000-0000-0000-0000-000000000009',
   'd0000000-0000-0000-0000-000000000015', 'a0000000-0000-0000-0000-000000000005',
   'MEDIUM', 38.0,
   'Reembolso processado — padrão suspeito identificado posteriormente',
   '{"ip": "91.132.147.168", "action": "refund", "event_id": "e0000000-0000-0000-0000-000000000003", "amount": 240.00, "fingerprint": "fp_malicious_002"}',
   false, NOW() - INTERVAL '9 days'),

  -- VPN detection
  ('f0000000-0000-0000-0000-000000000010',
   'd0000000-0000-0000-0000-000000000016', 'a0000000-0000-0000-0000-000000000004',
   'CRITICAL', 85.0,
   'Fingerprint vinculado a usuário bloqueado — tentativa via VPN',
   '{"ip": "103.75.190.11", "action": "purchase", "event_id": "e0000000-0000-0000-0000-000000000005", "quantity": 4, "amount": 2600.00, "fingerprint": "fp_malicious_001", "fingerprint_linked_to_blocked_user": true, "original_ip": "185.220.101.42"}',
   true, NOW() - INTERVAL '1 day'),

  -- Velocity alert
  ('f0000000-0000-0000-0000-000000000011',
   NULL, 'a0000000-0000-0000-0000-000000000004',
   'HIGH', 60.0,
   'Velocidade anormal de pedidos detectada',
   '{"ip": "185.220.101.42", "action": "velocity_check", "orders_in_1h": 6, "events_targeted": 3, "fingerprint": "fp_malicious_001"}',
   false, NOW() - INTERVAL '2 days' + INTERVAL '10 minutes'),

  -- Device fingerprint fraud
  ('f0000000-0000-0000-0000-000000000012',
   NULL, NULL,
   'HIGH', 60.0,
   'Múltiplas contas criadas a partir do mesmo dispositivo',
   '{"action": "device_check", "fingerprint": "fp_malicious_001", "accounts_from_fingerprint": 4, "ips_used": ["185.220.101.42", "103.75.190.11"]}',
   false, NOW() - INTERVAL '1 day' + INTERVAL '30 minutes')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- ALERTS: fraud-triggered alerts for admin dashboard
-- ============================================================
INSERT INTO alerts (id, type, severity, title, message, metadata, acknowledged, created_at)
VALUES
  -- Critical: high fraud score on bulk buy
  ('aa000000-0000-0000-0000-000000000001',
   'FRAUD_SCORE', 'CRITICAL',
   'Score de fraude crítico: Carlos Fraudador (92.0)',
   'Compra de 4 ingressos VIP para Rock in Ticketify 2026 bloqueada automaticamente. Trust score do usuário: 8.5. IP 185.220.101.42 com 6 pedidos na última hora. E-mail de domínio descartável (tempmail.com).',
   '{"user_id": "a0000000-0000-0000-0000-000000000004", "order_id": "d0000000-0000-0000-0000-000000000010", "score": 92.0, "user_email": "suspeito1@tempmail.com", "ip": "185.220.101.42"}',
   false, NOW() - INTERVAL '2 days'),

  -- Critical: chargeback alert
  ('aa000000-0000-0000-0000-000000000002',
   'CHARGEBACK', 'CRITICAL',
   'Chargeback recebido: Pedido #d0..0012 (R$ 360,00)',
   'Roberto Chargebacker (golpista@guerrillamail.com) disputou compra de 2 ingressos Plateia para O Fantasma da Ópera. Banco emissor abriu contestação. Valor: R$ 360,00.',
   '{"user_id": "a0000000-0000-0000-0000-000000000005", "order_id": "d0000000-0000-0000-0000-000000000012", "amount": 360.00, "user_email": "golpista@guerrillamail.com"}',
   false, NOW() - INTERVAL '3 days'),

  -- Critical: second chargeback — pattern
  ('aa000000-0000-0000-0000-000000000003',
   'CHARGEBACK', 'CRITICAL',
   'Segundo chargeback: Roberto Chargebacker — padrão de abuso',
   'Segundo chargeback do mesmo usuário em 7 dias. Total contestado: R$ 1.360,00. Usuário bloqueado automaticamente. Recomendação: reportar ao MercadoPago como fraude recorrente.',
   '{"user_id": "a0000000-0000-0000-0000-000000000005", "order_id": "d0000000-0000-0000-0000-000000000013", "amount": 1000.00, "total_chargebacks": 2, "total_amount": 1360.00, "user_blocked": true}',
   false, NOW() - INTERVAL '2 days'),

  -- Warning: credential stuffing detected
  ('aa000000-0000-0000-0000-000000000004',
   'FRAUD_SCORE', 'WARNING',
   'Possível credential stuffing detectado',
   '23 tentativas de login falhadas do IP 185.220.101.42 na última hora, mirando múltiplas contas. IP bloqueado temporariamente.',
   '{"ip": "185.220.101.42", "failed_attempts": 23, "targeted_accounts": 3, "action": "ip_blocked"}',
   false, NOW() - INTERVAL '2 days' + INTERVAL '30 minutes'),

  -- Warning: mass registration
  ('aa000000-0000-0000-0000-000000000005',
   'MASS_REGISTRATION', 'WARNING',
   'Registro em massa detectado: 6 contas do mesmo IP',
   '6 registros do IP 185.220.101.42 na última hora. Possível criação automatizada de contas. E-mails utilizam domínios descartáveis.',
   '{"ip": "185.220.101.42", "registrations": 6, "disposable_emails": true}',
   false, NOW() - INTERVAL '2 days'),

  -- Warning: order velocity
  ('aa000000-0000-0000-0000-000000000006',
   'ORDER_VELOCITY', 'WARNING',
   'Velocidade anormal de pedidos: IP 185.220.101.42',
   '6 pedidos de compra do mesmo IP em menos de 1 hora, mirando 3 eventos diferentes com quantidades máximas. Padrão típico de scalping ou fraude automatizada.',
   '{"ip": "185.220.101.42", "orders_1h": 6, "events_targeted": 3, "total_amount": 7520.00}',
   false, NOW() - INTERVAL '2 days' + INTERVAL '10 minutes'),

  -- Critical: VPN evasion attempt
  ('aa000000-0000-0000-0000-000000000007',
   'FRAUD_SCORE', 'CRITICAL',
   'Usuário bloqueado tentou comprar via VPN',
   'Carlos Fraudador (bloqueado) tentou realizar compra usando IP diferente (103.75.190.11) mas foi identificado pelo device fingerprint (fp_malicious_001). Pedido bloqueado automaticamente.',
   '{"user_id": "a0000000-0000-0000-0000-000000000004", "order_id": "d0000000-0000-0000-0000-000000000016", "original_ip": "185.220.101.42", "vpn_ip": "103.75.190.11", "fingerprint": "fp_malicious_001"}',
   false, NOW() - INTERVAL '1 day'),

  -- Info: legitimate refund (acknowledged)
  ('aa000000-0000-0000-0000-000000000008',
   'FRAUD_SCORE', 'INFO',
   'Reembolso processado: Pedido #d0..0014 (R$ 190,00)',
   'Reembolso de R$ 190,00 processado para João Comprador. Motivo: conflito de agenda. Nenhuma irregularidade detectada.',
   '{"user_id": "a0000000-0000-0000-0000-000000000003", "order_id": "d0000000-0000-0000-0000-000000000014", "amount": 190.00}',
   true, NOW() - INTERVAL '4 days')
ON CONFLICT (id) DO NOTHING;

COMMIT;

SQL

if [ $? -eq 0 ]; then
  echo ""
  info "Database seeded successfully!"
  echo ""
  info "Users:"
  echo "  Admin:        admin@ticketify.com.br     / Senha123"
  echo "  Organizador:  organizador@email.com      / Senha123"
  echo "  Comprador:    comprador@email.com        / Senha123"
  echo "  Fraudador:    suspeito1@tempmail.com     / Senha123  (BLOCKED, trust=8.5)"
  echo "  Chargebacker: golpista@guerrillamail.com / Senha123  (BLOCKED, trust=12.0)"
  echo ""
  info "Data created:"
  echo "  5 users (admin, organizer, buyer, 2 high-risk blocked)"
  echo "  10 events (SHOW, TEATRO, ESPORTES, FESTAS, CONFERENCIA, GASTRONOMIA, STAND_UP, EXPOSICAO, FESTIVAL, WORKSHOP)"
  echo "  18 ticket types (multiple per event)"
  echo "  10 orders:"
  echo "     3 CONFIRMED (legitimate buyer)"
  echo "     3 REJECTED (fraud detected)"
  echo "     2 CHARGEBACK (disputed payments)"
  echo "     2 REFUNDED (1 legitimate, 1 suspicious)"
  echo "  6 tickets (2 per confirmed order)"
  echo "  12 fraud logs (registrations, purchases, chargebacks, velocity, device fingerprint)"
  echo "  8 alerts (4 CRITICAL, 3 WARNING, 1 INFO acknowledged)"
  echo ""
  info "All events have banner images (picsum.photos) and detailed descriptions."
else
  error "Seed failed! Check errors above."
  exit 1
fi
