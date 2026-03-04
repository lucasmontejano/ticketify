CREATE TYPE application_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE organizer_applications (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES users(id) UNIQUE,
  phone            VARCHAR(20) NOT NULL,
  description      TEXT NOT NULL,
  social_media_url VARCHAR(500),
  website_url      VARCHAR(500),
  city             VARCHAR(255) NOT NULL,
  state            VARCHAR(2) NOT NULL,
  categories       TEXT[] NOT NULL,
  status           application_status DEFAULT 'PENDING',
  rejection_reason TEXT,
  reviewed_by      UUID REFERENCES users(id),
  reviewed_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_organizer_applications_user_id ON organizer_applications(user_id);
CREATE INDEX idx_organizer_applications_status ON organizer_applications(status);
