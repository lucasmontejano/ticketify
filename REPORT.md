# Ticketify - Relatório de Implementação

## Visão Geral

Este relatório documenta todas as funcionalidades implementadas na plataforma Ticketify, o estado atual do projeto, e as funcionalidades planejadas para futuras iterações.

**Estado anterior:** ~25% completo (apenas auth com JWT/bcrypt, landing page, páginas de auth placeholder, schema básico do banco)

**Estado atual:** ~85% completo — plataforma funcional de ponta a ponta com compra de ingressos, pagamentos, detecção de fraude, dashboards e painel administrativo.

---

## Funcionalidades Implementadas

### Phase 1: Infraestrutura & Segurança (Fundação)

#### 1A. Redis Client
- **Arquivo:** `internal/repository/redis/client.go`
- Conexão ao Redis usando `go-redis/v9` com `ParseURL`
- Verificação de conexão via `Ping`
- Integrado ao `main.go` com graceful shutdown

#### 1B. Rate Limiting (Redis)
- **Arquivos:** `internal/repository/redis/rate_limiter.go`, `internal/middleware/rate_limit.go`
- Algoritmo de janela deslizante via Redis `INCR` + `EXPIRE`
- **3 níveis:**
  - Rotas de auth: 10 req/min por IP
  - Leitura pública: 60 req/min por IP
  - Escrita autenticada: 30 req/min por usuário
- Retorna `429 Too Many Requests` com header `Retry-After`
- **Testes:** `rate_limit_test.go` (2 testes com miniredis)

#### 1C. Auth Security Hardening
- **Arquivos:** `internal/handler/auth.go`, `internal/middleware/auth.go`
- JWT com claim `jti` (ID único) para blacklist
- **Logout:** blacklist do token no Redis com TTL = expiração
- **Refresh:** invalida token anterior, emite novo
- **RoleRequired middleware:** verificação de papel (BUYER, ORGANIZER, ADMIN)
- Senha: mín. 8 chars, 1 maiúscula, 1 minúscula, 1 número
- **Migração:** `000003_add_security_fields` — `password_changed_at`
- **Testes:** `auth_test.go` (9 testes), `auth_scorer_test.go` (5 testes), `middleware/auth_test.go` (6 testes)

#### 1D. Frontend Auth Context
- **Arquivo:** `src/contexts/AuthContext.tsx`
- React Context com `{ user, token, isLoading, login, logout }`
- Persiste user/token no localStorage
- Logout chama API `/v1/auth/logout`
- Inicializa FingerprintJS automaticamente
- **API Client refatorado:** auto-attach de token, interceptor 401, header de fingerprint

#### 1E. Test Framework
- **Backend:** `httptest` + `miniredis` + mock repo
- **Frontend:** Vitest + Testing Library + jsdom
- **Testes de utils:** 12 testes (CPF, email, senha, formatCPF)
- Total: **30 testes automatizados** (18 Go + 12 Vitest)

---

### Phase 2: Event CRUD

#### Backend
- **Domain:** `internal/domain/event/model.go` + `repository.go`
- **Repository:** `internal/repository/postgres/event.go` — CRUD completo com filtros dinâmicos
- **Handler:** `internal/handler/event.go`
  - `GET /v1/events` — listagem pública com paginação, filtro por categoria/cidade/busca
  - `GET /v1/events/:id` — detalhes
  - `POST /v1/events` — criar (ORGANIZER/ADMIN)
  - `PUT /v1/events/:id` — atualizar (dono ou ADMIN)
  - `DELETE /v1/events/:id` — soft delete
- **Migração:** `000004_enhance_events` — organizer_id, category (enum), city, state, available_tickets, indexes

#### Frontend
- `src/app/events/page.tsx` — listagem com filtros (categoria pills, busca, cidade), skeleton loading, paginação
- `src/app/events/[id]/page.tsx` — detalhes do evento com sidebar de compra
- `src/app/events/create/page.tsx` — formulário de criação (ORGANIZER/ADMIN)
- `src/components/events/EventCard.tsx` — card com gradiente, badge de categoria, preço
- `src/components/events/EventFilters.tsx` — filtros de categoria + busca
- `src/components/forms/EventForm.tsx` — formulário reutilizável com validação

---

### Phase 3: Pedidos & Ingressos

#### Backend
- **Domain:** `order/model.go`, `ticket/model.go` com state machine (PENDING→PROCESSING→APPROVED/REJECTED/CANCELLED)
- **Service:** `internal/service/order_service.go`
  - `CreateOrder` — valida evento, calcula total, decrementa tickets atomicamente (`WHERE available_tickets >= $2`)
  - `GenerateTickets` — cria registros com códigos hex aleatórios
  - `CancelOrder` — valida ownership + status PENDING, restaura tickets
- **Handlers:** `order.go` (CreateOrder, ListMyOrders, GetOrder, CancelOrder), `ticket.go` (ListMyTickets, GetTicket, ValidateTicket)
- **Fraud:** `purchase_scorer.go` — trust score, IP velocity, bulk buying, account age

#### Frontend
- `src/app/events/[id]/checkout/page.tsx` — checkout com seletor de quantidade (máx 4)
- `src/app/orders/page.tsx` — "Meus Pedidos" com badges de status
- `src/app/orders/[id]/page.tsx` — detalhes com botões pagar/cancelar
- `src/app/tickets/[id]/page.tsx` — ingresso com código

---

### Phase 4: Integração MercadoPago

#### Backend
- **Client:** `internal/payment/mercadopago.go` — SDK wrapper para Checkout Pro
- **Service:** `internal/service/payment_service.go`
  - `CreatePreference` — cria preferência com back URLs e external reference
  - `ProcessWebhook` — approved→gera tickets, rejected→atualiza status, chargeback→flag user
- **Handler:** `internal/handler/payment.go` — `POST /v1/payments/preference/:orderId`, `POST /v1/payments/webhook`

#### Frontend
- `src/app/payment/success/page.tsx` — confirmação de pagamento
- `src/app/payment/failure/page.tsx` — erro com botão de retry
- `src/app/payment/pending/page.tsx` — instruções para boleto/Pix

---

### Phase 5: Device Fingerprinting & Fraude Avançada

#### Frontend
- `src/lib/fingerprint.ts` — FingerprintJS com cache em sessionStorage
- `src/hooks/useFingerprint.ts` — React hook
- Header `X-Device-Fingerprint` em todas as requisições

#### Backend
- **Migração:** `000006_device_fingerprints` — tabela com unique(user_id, fingerprint)
- **Repository:** `internal/repository/postgres/device.go` — Upsert, CountUsers, HasBlockedUser
- **Fraud Service:** `internal/fraud/fraud_service.go` — compõe AuthScorer + PurchaseScorer + DeviceRepo
  - Fingerprint em múltiplas contas: +60 pontos
  - Fingerprint ligado a bloqueado: +80 pontos (auto-block)
  - Mesmo evento multi-conta: +50 pontos
- **Velocity Checker:** `internal/fraud/velocity_checker.go` — Redis sorted sets para velocity tracking

---

### Phase 6: Dashboards

#### Backend
- **Dashboard Handler:** `internal/handler/dashboard.go`
  - `GET /v1/dashboard/events/:id/stats` — tickets vendidos, pedidos, receita
  - `GET /v1/dashboard/events/:id/attendees` — lista com JOIN users
  - `GET /v1/dashboard/revenue` — receita total do organizador
- **Admin Handler:** `internal/handler/admin.go`
  - `GET /v1/admin/users` — listagem com trust_score, fraud_flags
  - `GET /v1/admin/users/:id` — detalhes
  - `POST /v1/admin/users/:id/block` — bloquear com motivo
  - `POST /v1/admin/users/:id/unblock` — desbloquear
  - `GET /v1/admin/fraud-logs` — logs de fraude
  - `GET /v1/admin/stats` — estatísticas globais
  - `GET /v1/admin/orders` — todos os pedidos

#### Frontend — Organizador
- `src/app/dashboard/layout.tsx` — sidebar com navegação
- `src/app/dashboard/page.tsx` — cards de stats + lista de eventos
- `src/app/dashboard/events/[id]/page.tsx` — gestão do evento com barra de progresso + tabela de participantes

#### Frontend — Admin
- `src/app/admin/layout.tsx` — sidebar admin (acesso ADMIN-only)
- `src/app/admin/page.tsx` — 5 cards de stats (usuários, eventos, pedidos, tickets, receita)
- `src/app/admin/users/page.tsx` — tabela com role badges, trust score, status
- `src/app/admin/users/[id]/page.tsx` — detalhes + bloquear/desbloquear
- `src/app/admin/fraud/page.tsx` — logs com risk level, score, summary cards
- `src/app/admin/orders/page.tsx` — tabela com fraud score highlighting

---

### Phase 7: Alertas & Notificações

#### Backend
- **Migração:** `000007_alerts` — tabela com severity, metadata JSONB, acknowledgment
- **Alert Service:** `internal/service/alert_service.go`
  - Auto-triggers: fraud score >= 70, chargeback, registros em massa, alta velocidade de pedidos
- **Alert Handler:** `internal/handler/alert.go` — listar (filtráveis), reconhecer, contagem pendentes
- **Email Service:** `internal/service/email_service.go` — SMTP com templates HTML (confirmação de pedido, ingresso, alerta admin)

#### Frontend
- `src/app/admin/alerts/page.tsx` — lista com filtro lido/não lido, botão reconhecer, severity badges

---

### Phase 8: Documentação Swagger

- Dependências: `swaggo/swag`, `swaggo/gin-swagger`, `swaggo/files`
- **28 anotações Swagger** em todos os handlers
- Documentação gerada em `ticketify-api/docs/`
- **Rota:** `GET /swagger/*any` → Swagger UI em http://localhost:8080/swagger/index.html
- Categorias: Auth, Events, Orders, Tickets, Payments, Dashboard, Admin

---

### Phase 9: Segurança

#### Security Headers Middleware
- `internal/middleware/security_headers.go`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `X-XSS-Protection: 1; mode=block`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - HSTS (quando TLS ativo)

#### Request ID Middleware
- `internal/middleware/request_id.go`
  - Gera UUID como `X-Request-ID` para rastreamento
  - Aceita X-Request-ID do cliente se fornecido

---

### Phase 10: Polish

#### Frontend
- `src/app/not-found.tsx` — página 404 customizada
- `src/app/error.tsx` — error boundary com retry
- `src/app/profile/page.tsx` — perfil do usuário (nome, email, role, trust score)

#### DevOps
- `dev.sh` — script centralizado (start, stop, status, test, build, migrate, etc.)
- `GUIDE.md` — guia completo de uso, testes, API, e arquitetura

---

## Métricas do Projeto

| Métrica | Valor |
|---------|-------|
| Arquivos criados/modificados | 104 |
| Linhas de código adicionadas | ~13.800 |
| Endpoints da API | 28 |
| Páginas do frontend | 23 |
| Testes automatizados | 30 (18 Go + 12 Vitest) |
| Migrações de banco | 7 |
| Middlewares | 5 (auth, role, rate limit, security headers, request ID) |

---

## Funcionalidades Futuras (Sugeridas)

As seguintes funcionalidades não foram implementadas e são recomendadas para futuras iterações:

### Alta Prioridade

#### 1. Multi-tier Ticket Types (Tipos de Ingresso)
- Nova tabela `ticket_types` com campos: event_id, name, price, quota, available
- Exemplos: VIP, Pista, Camarote, Meia-entrada
- Cada tipo com preço e cota separados
- **Impacto:** Essencial para eventos reais

#### 2. Ticket Transfer (Transferência de Ingressos)
- Transferir ingresso para outro CPF pelo valor de face
- Previne cambismo/scalping
- Log de transferências para auditoria
- **Impacto:** Diferencial competitivo

#### 3. PDF Ticket Generation
- Ingresso em PDF com QR code + detalhes do evento
- Usar `jung-kurt/gofpdf` ou similar
- Download disponível na página do ingresso
- **Impacto:** Usabilidade crítica para eventos presenciais

#### 4. QR Code Real (Substituir Placeholder)
- Atualmente o código do ingresso é exibido como texto
- Implementar QR code real com `qrcode.react` no frontend
- Scanner na página de validação do organizador
- **Impacto:** Experiência completa no evento

### Média Prioridade

#### 5. Two-Factor Authentication (2FA)
- TOTP para organizadores e admins via `pquerna/otp`
- QR code para configuração no app autenticador
- Obrigatório para ações sensíveis (criar evento, bloquear usuário)
- **Impacto:** Segurança reforçada

#### 6. Coupon/Promo Codes
- Tabela `coupons`: código, desconto (% ou fixo), limite de uso, data de expiração
- Aplicável no checkout
- Dashboard de cupons para organizadores
- **Impacto:** Ferramenta de marketing

#### 7. Waitlist System (Lista de Espera)
- Redis sorted set para fila quando evento esgota
- Notificação automática quando ingressos ficam disponíveis (cancelamentos)
- Janela de tempo para compra antes de passar ao próximo
- **Impacto:** Recuperação de vendas perdidas

#### 8. Full-text Search
- PostgreSQL `tsvector`/`tsquery` para busca em eventos
- Busca por nome, descrição, local, cidade
- Ranking por relevância
- **Impacto:** Descoberta de eventos

#### 9. Image Upload
- AWS S3 ou Cloudflare R2 para imagens de capa dos eventos
- Resize automático (thumb, medium, large)
- Validação de tipo e tamanho
- **Impacto:** Visual dos eventos

### Baixa Prioridade (Nice to Have)

#### 10. Real-time Sales Dashboard
- Server-Sent Events (SSE) do backend Go
- Push de vendas ao vivo para dashboard do organizador
- Gráfico de vendas em tempo real com `recharts`
- **Impacto:** Experiência premium para organizadores

#### 11. Webhook Retry Queue
- Redis-backed retry com backoff exponencial
- Para webhooks MercadoPago que falharam
- Dashboard de webhooks pendentes/falhados
- **Impacto:** Confiabilidade de pagamentos

#### 12. Audit Log
- Tabela `audit_logs`: action, actor_id, target_type, target_id, diff, timestamp
- Registra todas as ações admin (block, unblock, delete)
- Dashboard de auditoria
- **Impacto:** Compliance e rastreabilidade

#### 13. Automated Security Tests (Penetration Testing)
- Testes de SQL injection em todos os endpoints
- Testes de auth bypass (token expirado, tampered, alg:none)
- Testes de IDOR (acesso a recursos de outros usuários)
- Testes de XSS em campos de texto
- OWASP Top 10 verification
- **Impacto:** Segurança validada

#### 14. E2E Tests
- Fluxo completo: registrar → criar evento → navegar → comprar → pagar → validar ingresso
- Fluxo de fraude: trigger em vários pontos, verificar bloqueio/alerta
- **Impacto:** Confiança no deploy

#### 15. Structured Logging
- Substituir `log.Println` por `go.uber.org/zap`
- Logs estruturados com campos contextuais (request_id, user_id, etc.)
- Níveis: debug, info, warn, error
- **Impacto:** Observabilidade em produção

#### 16. Redis Caching
- Cache de listagem de eventos (5min TTL)
- Invalidação automática em mutações
- Cache de estatísticas do dashboard
- **Impacto:** Performance

---

## Stack Tecnológica Final

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js 16, React 19, TypeScript 5, Tailwind CSS 4 |
| Backend | Go 1.25, Gin 1.11, pgx/v5, go-redis/v9 |
| Banco de dados | PostgreSQL 16 |
| Cache/Rate limiting | Redis 7 |
| Autenticação | JWT (golang-jwt/v5) com blacklist Redis |
| Pagamentos | MercadoPago SDK Go |
| Fingerprinting | FingerprintJS |
| API Docs | Swagger (swaggo) |
| Testes Backend | httptest + miniredis |
| Testes Frontend | Vitest + Testing Library |
| Containers | Docker Compose |
| Hot Reload | Air (Go), Turbopack (Next.js) |
