# Ticketify - Guia Completo

## Requisitos

- **Node.js** 18+
- **Go** 1.25+
- **Docker** (para PostgreSQL e Redis)
- **golang-migrate** CLI (`go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest`)
- **air** (hot reload Go: `go install github.com/air-verse/air@latest`)
- **swag** (Swagger docs: `go install github.com/swaggo/swag/cmd/swag@latest`)

---

## Início Rápido

```bash
# 1. Clonar e instalar dependências
cd ticketify
npm install                          # Frontend
cd ticketify-api && go mod download  # Backend

# 2. Subir tudo de uma vez
cd ..
./dev.sh start
```

Acesse:
- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:8080
- **Swagger:** http://localhost:8080/swagger/index.html

---

## dev.sh - Atalhos de Desenvolvimento

O arquivo `dev.sh` na raiz do projeto centraliza todos os comandos:

| Comando | Descrição |
|---------|-----------|
| `./dev.sh start` | Sobe Docker + migrations + backend + frontend |
| `./dev.sh stop` | Para todos os serviços |
| `./dev.sh restart` | Reinicia tudo |
| `./dev.sh status` | Mostra o que está rodando |
| `./dev.sh db` | Sobe apenas Docker (PostgreSQL + Redis) |
| `./dev.sh migrate` | Roda migrações do banco |
| `./dev.sh backend` | Sobe apenas o backend Go (com air) |
| `./dev.sh frontend` | Sobe apenas o frontend Next.js |
| `./dev.sh test` | Roda todos os testes (Go + Vitest) |
| `./dev.sh build` | Build de produção (backend + frontend) |

---

## Rodando os Testes

### Backend (Go)

```bash
cd ticketify-api

# Todos os testes
go test ./... -v

# Testes específicos
go test ./internal/handler/ -v -run TestRegister     # Testes de registro
go test ./internal/handler/ -v -run TestLogin         # Testes de login
go test ./internal/fraud/ -v                          # Testes de fraud scoring
go test ./internal/middleware/ -v                      # Testes de middleware (auth, rate limit)

# Com cobertura
go test ./... -cover
```

**Testes existentes:**
- `internal/handler/auth_test.go` — Register (valid, duplicate, invalid CPF, weak password, fraud block), Login (valid, wrong password, blocked user), password validation
- `internal/fraud/auth_scorer_test.go` — Fraud scoring (low risk, disposable email, same IP mass registration, credential stuffing)
- `internal/middleware/auth_test.go` — JWT validation (valid, missing, expired, blacklisted), role checking
- `internal/middleware/rate_limit_test.go` — Rate limiting (under/over limit)

### Frontend (Vitest)

```bash
# Na raiz do projeto
npx vitest run          # Roda uma vez
npx vitest              # Modo watch
npx vitest run --coverage  # Com cobertura
```

**Testes existentes:**
- `src/__tests__/lib/utils.test.ts` — Validação de CPF, email, senha, formatCPF (12 testes)

### Tudo de uma vez

```bash
./dev.sh test
```

---

## Estrutura da API

### Autenticação (`/v1/auth/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| POST | `/v1/auth/register` | Registrar (name, email, cpf, password) | Não |
| POST | `/v1/auth/login` | Login (email, password) | Não |
| POST | `/v1/auth/logout` | Logout (invalida JWT) | Sim |
| POST | `/v1/auth/refresh` | Renovar token | Sim |

**Regras de senha:** mínimo 8 caracteres, 1 maiúscula, 1 minúscula, 1 número.

### Eventos (`/v1/events/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| GET | `/v1/events` | Listar (filtros: page, category, city, search) | Não |
| GET | `/v1/events/:id` | Detalhes | Não |
| POST | `/v1/events` | Criar evento | ORGANIZER/ADMIN |
| PUT | `/v1/events/:id` | Atualizar (dono ou admin) | ORGANIZER/ADMIN |
| DELETE | `/v1/events/:id` | Desativar (soft delete) | ORGANIZER/ADMIN |

**Categorias:** SHOW, FESTIVAL, TEATRO, ESPORTE, PALESTRA, WORKSHOP, OUTRO

### Pedidos (`/v1/orders/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| POST | `/v1/orders` | Criar pedido (event_id, quantity 1-4) | Sim |
| GET | `/v1/orders/me` | Meus pedidos | Sim |
| GET | `/v1/orders/:id` | Detalhes do pedido | Sim |
| POST | `/v1/orders/:id/cancel` | Cancelar (apenas PENDING) | Sim |

### Ingressos (`/v1/tickets/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| GET | `/v1/tickets/me` | Meus ingressos | Sim |
| GET | `/v1/tickets/:id` | Detalhes do ingresso | Sim |
| POST | `/v1/tickets/:id/validate` | Validar na entrada | ORGANIZER/ADMIN |

### Pagamentos (`/v1/payments/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| POST | `/v1/payments/preference/:orderId` | Criar preferência MercadoPago | Sim |
| POST | `/v1/payments/webhook` | Webhook MercadoPago | Não (assinatura) |

**Cartões de teste (Sandbox MercadoPago):**
- Aprovado: `5031 4332 1540 6351` (Mastercard), CVV `123`, CPF `12345678909`
- Rejeitado: `4000 0000 0000 0002`

### Dashboard Organizador (`/v1/dashboard/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| GET | `/v1/dashboard/events` | Meus eventos | ORGANIZER/ADMIN |
| GET | `/v1/dashboard/events/:id/stats` | Estatísticas do evento | ORGANIZER/ADMIN |
| GET | `/v1/dashboard/events/:id/attendees` | Participantes | ORGANIZER/ADMIN |
| GET | `/v1/dashboard/revenue` | Receita total | ORGANIZER/ADMIN |

### Admin (`/v1/admin/`)

| Método | Rota | Descrição | Auth |
|--------|------|-----------|------|
| GET | `/v1/admin/users` | Listar usuários | ADMIN |
| GET | `/v1/admin/users/:id` | Detalhes do usuário | ADMIN |
| POST | `/v1/admin/users/:id/block` | Bloquear usuário | ADMIN |
| POST | `/v1/admin/users/:id/unblock` | Desbloquear | ADMIN |
| GET | `/v1/admin/fraud-logs` | Logs de fraude | ADMIN |
| GET | `/v1/admin/stats` | Estatísticas da plataforma | ADMIN |
| GET | `/v1/admin/orders` | Todos os pedidos | ADMIN |
| GET | `/v1/admin/alerts` | Alertas (filtros: severity, acknowledged) | ADMIN |
| POST | `/v1/admin/alerts/:id/acknowledge` | Reconhecer alerta | ADMIN |
| GET | `/v1/admin/alerts/count` | Contagem de alertas pendentes | ADMIN |

---

## Páginas do Frontend

| Rota | Descrição | Acesso |
|------|-----------|--------|
| `/` | Landing page | Público |
| `/login` | Login | Público |
| `/register` | Cadastro | Público |
| `/events` | Listagem de eventos (filtros, busca) | Público |
| `/events/[id]` | Detalhes do evento | Público |
| `/events/create` | Criar evento | ORGANIZER/ADMIN |
| `/events/[id]/checkout` | Checkout (comprar ingressos) | Autenticado |
| `/orders` | Meus pedidos | Autenticado |
| `/orders/[id]` | Detalhes do pedido | Autenticado |
| `/tickets/[id]` | Ingresso com código | Autenticado |
| `/profile` | Meu perfil | Autenticado |
| `/payment/success` | Pagamento aprovado | Autenticado |
| `/payment/failure` | Pagamento recusado | Autenticado |
| `/payment/pending` | Pagamento pendente | Autenticado |
| `/dashboard` | Dashboard organizador (stats + eventos) | ORGANIZER/ADMIN |
| `/dashboard/events/[id]` | Gestão do evento (stats + participantes) | ORGANIZER/ADMIN |
| `/admin` | Painel administrativo (stats gerais) | ADMIN |
| `/admin/users` | Gestão de usuários | ADMIN |
| `/admin/users/[id]` | Detalhes + bloquear/desbloquear | ADMIN |
| `/admin/fraud` | Logs de fraude | ADMIN |
| `/admin/orders` | Gestão de pedidos | ADMIN |
| `/admin/alerts` | Alertas do sistema | ADMIN |

---

## Sistema de Fraude

O sistema de detecção de fraude opera em múltiplas camadas:

### No Registro
- Email descartável (tempmail, guerrilla, etc.) → +40 pontos
- Muitos registros do mesmo IP/hora → +30 pontos
- Fingerprint ligado a usuário bloqueado → +80 pontos (auto-block)
- Mesmo fingerprint em múltiplas contas → +60 pontos

### No Login
- Tentativas falhas excessivas → +25 pontos
- Credential stuffing (muitos IPs/emails) → +20 pontos

### Na Compra
- Trust score baixo (<50) → +20 pontos
- Muitos pedidos/IP/hora → +30 pontos
- Compra em massa (mesmo evento, múltiplos pedidos) → +25 pontos
- Conta criada há menos de 1 hora → +15 pontos

**Níveis de risco:**
- LOW (0-29): Permitido
- MEDIUM (30-59): Permitido, logado
- HIGH (60-89): Bloqueado, alerta gerado
- CRITICAL (90+): Bloqueado, alerta + auto-block

---

## Rate Limiting

| Escopo | Limite | Janela |
|--------|--------|--------|
| Geral (por IP) | 60 req | 1 min |
| Auth (por IP) | 10 req | 1 min |
| Escrita autenticada (por user) | 30 req | 1 min |

Retorna `429 Too Many Requests` com header `Retry-After`.

---

## Segurança

### Headers HTTP
Todas as respostas incluem:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Request-ID` (rastreamento)

### JWT
- Tokens incluem `jti` (ID único) para blacklist no logout
- Blacklist armazenada no Redis com TTL = expiração do token
- Refresh gera novo token e invalida o anterior

### Device Fingerprinting
- Frontend coleta fingerprint via FingerprintJS
- Enviado no header `X-Device-Fingerprint`
- Backend rastreia fingerprints por usuário
- Detecta multi-account, dispositivos de usuários bloqueados

---

## Variáveis de Ambiente

Arquivo `ticketify-api/.env`:

```env
# Servidor
ENV=development
PORT=8080
FRONTEND_URL=http://localhost:3000

# Banco de dados
DATABASE_URL=postgres://postgres:postgres@localhost:5433/ticketify_dev?sslmode=disable

# Redis
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=seu_secret_aqui

# Mercado Pago (sandbox)
MERCADOPAGO_ACCESS_TOKEN=TEST-xxxx
MERCADOPAGO_WEBHOOK_SECRET=seu_webhook_secret

# Email (opcional)
SMTP_HOST=
SMTP_PORT=587
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_FROM=noreply@ticketify.com.br
```

Frontend (`/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

---

## Migrações do Banco

```bash
cd ticketify-api

# Aplicar todas
migrate -path migrations -database "$DATABASE_URL" up

# Reverter última
migrate -path migrations -database "$DATABASE_URL" down 1

# Ver versão atual
migrate -path migrations -database "$DATABASE_URL" version
```

**Migrações existentes:**
1. `000001` — Schema inicial (users, events, orders, tickets, fraud_logs, login_attempts)
2. `000002` — Campos de auth (trust_score, fraud_flags, block_reason)
3. `000003` — password_changed_at
4. `000004` — Enhancements de events (organizer_id, category, city, state, available_tickets)
5. `000005` — quantity em orders
6. `000006` — device_fingerprints
7. `000007` — alerts

---

## Swagger / API Docs

Após rodar o backend, acesse:

**http://localhost:8080/swagger/index.html**

Para regenerar os docs após alterar anotações:
```bash
cd ticketify-api
swag init -g cmd/server/main.go -o docs
```

---

## Fluxo Completo de Teste

1. **Registrar** em http://localhost:3000/register (role padrão: BUYER)
2. **Login** em http://localhost:3000/login
3. **Criar evento** (precisa de role ORGANIZER — altere via SQL: `UPDATE users SET role='ORGANIZER' WHERE email='...'`)
4. **Navegar eventos** em http://localhost:3000/events
5. **Comprar ingresso** — clique no evento → Comprar → Checkout
6. **Ver pedidos** em http://localhost:3000/orders
7. **Dashboard** em http://localhost:3000/dashboard (organizador)
8. **Admin** em http://localhost:3000/admin (altere role para ADMIN via SQL)

### Promover usuário a organizador/admin via SQL:
```sql
-- Conectar ao PostgreSQL
psql -h localhost -p 5433 -U postgres -d ticketify_dev

-- Promover a organizador
UPDATE users SET role = 'ORGANIZER' WHERE email = 'seu@email.com';

-- Promover a admin
UPDATE users SET role = 'ADMIN' WHERE email = 'seu@email.com';
```

---

## Arquitetura

```
ticketify/
├── src/                          # Frontend (Next.js)
│   ├── app/                      # App Router pages
│   ├── components/               # React components
│   ├── contexts/AuthContext.tsx   # Auth state management
│   ├── hooks/                    # Custom hooks
│   ├── lib/api-client.ts         # Typed API client
│   └── __tests__/                # Frontend tests
├── ticketify-api/                # Backend (Go)
│   ├── cmd/server/main.go        # Entry point + routes
│   ├── internal/
│   │   ├── config/               # Environment config
│   │   ├── domain/               # Domain models + repository interfaces
│   │   ├── fraud/                # Fraud detection (auth, purchase, velocity, device)
│   │   ├── handler/              # HTTP handlers
│   │   ├── middleware/           # Auth, rate limit, security, request ID
│   │   ├── payment/              # MercadoPago integration
│   │   ├── repository/           # PostgreSQL + Redis implementations
│   │   ├── service/              # Business logic (order, payment, alert, email)
│   │   └── testutil/             # Test mocks
│   ├── migrations/               # SQL migrations
│   └── docs/                     # Swagger generated docs
├── dev.sh                        # Dev environment helper
├── CLAUDE.md                     # AI assistant instructions
└── GUIDE.md                      # This file
```
