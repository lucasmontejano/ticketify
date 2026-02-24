DROP INDEX IF EXISTS idx_orders_stale_processing;
ALTER TABLE orders DROP COLUMN IF EXISTS payment_check_count;
ALTER TABLE orders DROP COLUMN IF EXISTS payment_checked_at;
