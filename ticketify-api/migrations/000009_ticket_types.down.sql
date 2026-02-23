ALTER TABLE tickets DROP COLUMN IF EXISTS ticket_type_id;
ALTER TABLE orders DROP COLUMN IF EXISTS ticket_type_id;
DROP TABLE IF EXISTS ticket_types;
