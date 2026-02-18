-- Extensão para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tipos enum
CREATE TYPE order_status AS ENUM (
  'PENDING', 'PROCESSING', 'APPROVED',
  'REJECTED', 'CANCELLED', 'REFUNDED', 'CHARGEBACK'
);

CREATE TYPE risk_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- Tabela de usuários
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  phone_number  VARCHAR(20),
  phone_verified BOOLEAN DEFAULT FALSE,
  trust_score   DECIMAL(5,2) DEFAULT 50.0,
  fraud_flags   INTEGER DEFAULT 0,
  is_blocked    BOOLEAN DEFAULT FALSE,
  block_reason  TEXT,
  last_login_ip VARCHAR(45),
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de eventos
CREATE TABLE events (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255) NOT NULL,
  description   TEXT,
  venue         VARCHAR(255),
  event_date    TIMESTAMPTZ NOT NULL,
  total_tickets INTEGER NOT NULL,
  price         DECIMAL(10,2) NOT NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de pedidos
CREATE TABLE orders (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id            UUID NOT NULL REFERENCES users(id),
  event_id           UUID NOT NULL REFERENCES events(id),
  amount             DECIMAL(10,2) NOT NULL,
  currency           VARCHAR(3) DEFAULT 'BRL',
  status             order_status DEFAULT 'PENDING',
  mercadopago_id     VARCHAR(255) UNIQUE,
  payment_method     VARCHAR(50),
  buyer_ip           VARCHAR(45) NOT NULL,
  buyer_user_agent   TEXT,
  buyer_fingerprint  VARCHAR(255),
  fraud_score        DECIMAL(5,2) DEFAULT 0,
  fraud_checks       JSONB,
  is_high_risk       BOOLEAN DEFAULT FALSE,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de ingressos
CREATE TABLE tickets (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id   UUID NOT NULL REFERENCES orders(id),
  event_id   UUID NOT NULL REFERENCES events(id),
  user_id    UUID NOT NULL REFERENCES users(id),
  code       VARCHAR(50) UNIQUE NOT NULL,
  is_used    BOOLEAN DEFAULT FALSE,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de logs de fraude
CREATE TABLE fraud_logs (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id   VARCHAR(255),
  user_id    UUID REFERENCES users(id),
  risk_level risk_level NOT NULL,
  score      DECIMAL(5,2) NOT NULL,
  reason     TEXT,
  details    JSONB,
  blocked    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_buyer_ip ON orders(buyer_ip);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_fraud_logs_user_id ON fraud_logs(user_id);
CREATE INDEX idx_fraud_logs_created_at ON fraud_logs(created_at);
