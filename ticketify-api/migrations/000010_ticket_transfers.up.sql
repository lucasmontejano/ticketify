-- Campos de transferência nos tickets
ALTER TABLE tickets ADD COLUMN original_user_id UUID REFERENCES users(id);
ALTER TABLE tickets ADD COLUMN is_transferred BOOLEAN DEFAULT FALSE;

-- Backfill original_user_id
UPDATE tickets SET original_user_id = user_id WHERE original_user_id IS NULL;
ALTER TABLE tickets ALTER COLUMN original_user_id SET NOT NULL;

-- Tabela de transferências
CREATE TABLE ticket_transfers (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id       UUID NOT NULL REFERENCES tickets(id) UNIQUE,
  from_user_id    UUID NOT NULL REFERENCES users(id),
  to_user_id      UUID NOT NULL REFERENCES users(id),
  transferred_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ticket_transfers_from_user ON ticket_transfers(from_user_id);
CREATE INDEX idx_ticket_transfers_to_user ON ticket_transfers(to_user_id);
