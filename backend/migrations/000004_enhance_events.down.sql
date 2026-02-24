DROP INDEX IF EXISTS idx_events_organizer_id;
DROP INDEX IF EXISTS idx_events_category;
DROP INDEX IF EXISTS idx_events_city;
DROP INDEX IF EXISTS idx_events_event_date;
DROP INDEX IF EXISTS idx_events_is_active;

ALTER TABLE events DROP COLUMN IF EXISTS organizer_id;
ALTER TABLE events DROP COLUMN IF EXISTS category;
ALTER TABLE events DROP COLUMN IF EXISTS image_url;
ALTER TABLE events DROP COLUMN IF EXISTS city;
ALTER TABLE events DROP COLUMN IF EXISTS state;
ALTER TABLE events DROP COLUMN IF EXISTS available_tickets;

DROP TYPE IF EXISTS event_category;
