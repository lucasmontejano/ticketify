# Ticketify

Plataforma brasileira de venda de ingressos online, com arquitetura frontend/backend separada.

## Tecnologias

### Frontend
- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** para estilização
- **date-fns** para formatação de datas

### Backend
- **Go** com framework **Gin**
- **PostgreSQL 16** (driver pgx, queries via sqlc)
- **Redis 7** para cache e rate limiting
- **JWT** para autenticação
- **MercadoPago SDK** para pagamentos
- **Zap** para logging estruturado
- **golang-migrate** para migrações de banco

### Infraestrutura
- **Docker Compose** para PostgreSQL e Redis em desenvolvimento
- **Air** para hot reload do Go em desenvolvimento

## Estrutura do Projeto

```
ticketify/
├── src/                          # Frontend Next.js
│   ├── app/
│   │   ├── (auth)/               # Páginas de login e registro
│   │   ├── events/               # Listagem de eventos
│   │   ├── layout.tsx            # Layout raiz
│   │   ├── page.tsx              # Página inicial
│   │   └── globals.css
│   ├── components/
│   │   ├── forms/                # LoginForm, RegisterForm
│   │   ├── layout/               # Navbar, Footer
│   │   └── ui/                   # Button, Card, Input
│   └── lib/
│       ├── api-client.ts         # Cliente HTTP para API Go
│       └── utils.ts              # Validação (CPF, email, senha)
│
├── ticketify-api/                # Backend Go
│   ├── cmd/server/main.go        # Ponto de entrada
│   ├── internal/
│   │   ├── config/               # Configurações
│   │   ├── domain/               # Modelos de domínio
│   │   │   ├── user/
│   │   │   ├── event/
│   │   │   ├── order/
│   │   │   └── ticket/
│   │   ├── handler/              # Handlers HTTP
│   │   ├── middleware/           # Auth, rate-limit, fraud-check
│   │   ├── repository/
│   │   │   ├── postgres/         # Queries SQL
│   │   │   └── redis/            # Cache
│   │   ├── fraud/                # Detecção de fraude
│   │   └── payment/              # Integração MercadoPago
│   ├── migrations/               # Migrações SQL
│   ├── docker-compose.yml        # PostgreSQL + Redis
│   ├── .air.toml                 # Config do hot reload
│   ├── .env                      # Variáveis de ambiente
│   └── go.mod
│
├── package.json                  # Dependências do frontend
├── CLAUDE.md                     # Instruções para Claude Code
└── README.md
```

## Setup

### Pré-requisitos

- **Node.js** 18+
- **Go** 1.22+
- **Docker** e **Docker Compose**
- **Air** (`go install github.com/air-verse/air@latest`)
- **migrate** (`go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest`)

### 1. Subir os containers (PostgreSQL + Redis)

```bash
cd ticketify-api
docker-compose up -d
```

### 2. Rodar as migrações

```bash
cd ticketify-api
migrate -path migrations -database "postgres://postgres:postgres@localhost:5433/ticketify_dev?sslmode=disable" up
```

### 3. Iniciar o backend Go

```bash
cd ticketify-api
air
```

O servidor inicia em `http://localhost:8080`. Teste com `http://localhost:8080/health`.

### 4. Iniciar o frontend Next.js

```bash
# Na raiz do projeto
npm install
npm run dev
```

O frontend inicia em `http://localhost:3000`.

## Variáveis de Ambiente

### Frontend (`.env.local` na raiz)

| Variável | Descrição | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | URL do backend Go | `http://localhost:8080` |

### Backend (`ticketify-api/.env`)

| Variável | Descrição | Default |
|---|---|---|
| `ENV` | Ambiente (development/production) | `development` |
| `PORT` | Porta do servidor | `8080` |
| `FRONTEND_URL` | URL do frontend (CORS) | `http://localhost:3000` |
| `DATABASE_URL` | String de conexão PostgreSQL | - |
| `REDIS_URL` | Endereço do Redis | `localhost:6379` |
| `JWT_SECRET` | Secret para tokens JWT | - |
| `MERCADOPAGO_ACCESS_TOKEN` | Token de acesso MercadoPago | - |
| `MERCADOPAGO_WEBHOOK_SECRET` | Secret para validar webhooks | - |

## API Endpoints

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/v1/ping` | Teste de conectividade |

> Endpoints de autenticação, eventos, pedidos e pagamentos serão implementados progressivamente.

## Comandos Úteis

```bash
# Parar containers
cd ticketify-api && docker-compose down

# Reverter última migração
migrate -path migrations -database "postgres://postgres:postgres@localhost:5433/ticketify_dev?sslmode=disable" down 1

# Build de produção do frontend
npm run build

# Build do binário Go
cd ticketify-api && go build -o ticketify-api ./cmd/server
```
