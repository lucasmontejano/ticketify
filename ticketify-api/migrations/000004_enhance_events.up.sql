-- Event categories enum
CREATE TYPE event_category AS ENUM ('SHOW', 'TEATRO', 'ESPORTES', 'FESTAS', 'CONFERENCIA', 'WORKSHOP', 'OUTRO');

-- Enhance events table
ALTER TABLE events ADD COLUMN organizer_id UUID REFERENCES users(id);
ALTER TABLE events ADD COLUMN category event_category DEFAULT 'OUTRO';
ALTER TABLE events ADD COLUMN image_url TEXT;
ALTER TABLE events ADD COLUMN city VARCHAR(100);
ALTER TABLE events ADD COLUMN state VARCHAR(2);
ALTER TABLE events ADD COLUMN available_tickets INTEGER;

-- Set available_tickets = total_tickets for existing rows
UPDATE events SET available_tickets = total_tickets WHERE available_tickets IS NULL;

-- Indexes
CREATE INDEX idx_events_organizer_id ON events(organizer_id);
CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_city ON events(city);
CREATE INDEX idx_events_event_date ON events(event_date);
CREATE INDEX idx_events_is_active ON events(is_active);
