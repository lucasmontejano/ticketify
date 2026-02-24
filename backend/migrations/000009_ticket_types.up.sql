-- Tabela de tipos de ingresso
CREATE TABLE ticket_types (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id           UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name               VARCHAR(100) NOT NULL,
  description        TEXT,
  price              DECIMAL(10,2) NOT NULL,
  total_quantity     INTEGER NOT NULL,
  available_quantity INTEGER NOT NULL,
  is_active          BOOLEAN DEFAULT TRUE,
  sort_order         INTEGER DEFAULT 0,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ticket_types_event_id ON ticket_types(event_id);

-- Adicionar ticket_type_id em orders e tickets (nullable primeiro para backfill)
ALTER TABLE orders ADD COLUMN ticket_type_id UUID REFERENCES ticket_types(id);
ALTER TABLE tickets ADD COLUMN ticket_type_id UUID REFERENCES ticket_types(id);

-- Backfill: criar um tipo "Ingresso" padrão para cada evento existente
INSERT INTO ticket_types (event_id, name, description, price, total_quantity, available_quantity, sort_order)
SELECT id, 'Ingresso', 'Ingresso padrão', price, total_tickets, available_tickets, 0
FROM events;

-- Backfill: associar orders e tickets existentes ao tipo padrão
UPDATE orders o SET ticket_type_id = tt.id
FROM ticket_types tt WHERE tt.event_id = o.event_id AND tt.name = 'Ingresso';

UPDATE tickets t SET ticket_type_id = tt.id
FROM ticket_types tt WHERE tt.event_id = t.event_id AND tt.name = 'Ingresso';

-- Agora tornar NOT NULL
ALTER TABLE orders ALTER COLUMN ticket_type_id SET NOT NULL;
ALTER TABLE tickets ALTER COLUMN ticket_type_id SET NOT NULL;
