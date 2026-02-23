DROP TABLE IF EXISTS ticket_transfers;
ALTER TABLE tickets DROP COLUMN IF EXISTS is_transferred;
ALTER TABLE tickets DROP COLUMN IF EXISTS original_user_id;
