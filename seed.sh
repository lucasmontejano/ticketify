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
  echo "  10 events (SHOW, TEATRO, ESPORTES, FESTAS, CONFERENCIA, GASTRONOMIA, STAND_UP, EXPOSICAO, FESTIVAL, WORKSHOP)"
  echo "  18 ticket types (multiple per event)"
  echo "  3 orders (buyer, CONFIRMED status)"
  echo "  6 tickets (2 per order)"
  echo ""
  info "All events have banner images (picsum.photos) and detailed descriptions."
else
  error "Seed failed! Check errors above."
  exit 1
fi
