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
