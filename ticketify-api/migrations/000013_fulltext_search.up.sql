-- Add tsvector column for full-text search on events
ALTER TABLE events ADD COLUMN search_vector tsvector;

-- Create GIN index for fast full-text search
CREATE INDEX idx_events_search_vector ON events USING GIN (search_vector);

-- Function to update the search vector
CREATE OR REPLACE FUNCTION events_search_vector_update() RETURNS trigger AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('portuguese', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('portuguese', COALESCE(NEW.description, '')), 'B') ||
        setweight(to_tsvector('portuguese', COALESCE(NEW.venue, '')), 'C') ||
        setweight(to_tsvector('portuguese', COALESCE(NEW.city, '')), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update search_vector on INSERT/UPDATE
CREATE TRIGGER trg_events_search_vector
    BEFORE INSERT OR UPDATE OF name, description, venue, city
    ON events
    FOR EACH ROW
    EXECUTE FUNCTION events_search_vector_update();

-- Populate search_vector for existing rows
UPDATE events SET search_vector =
    setweight(to_tsvector('portuguese', COALESCE(name, '')), 'A') ||
    setweight(to_tsvector('portuguese', COALESCE(description, '')), 'B') ||
    setweight(to_tsvector('portuguese', COALESCE(venue, '')), 'C') ||
    setweight(to_tsvector('portuguese', COALESCE(city, '')), 'C');
