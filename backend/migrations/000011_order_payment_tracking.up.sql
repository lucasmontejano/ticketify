-- Campos de rastreamento de pagamento
ALTER TABLE orders ADD COLUMN payment_checked_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN payment_check_count INTEGER DEFAULT 0;

-- Índice para consulta de pedidos em processamento
CREATE INDEX idx_orders_stale_processing ON orders(status, created_at) WHERE status = 'PROCESSING';
