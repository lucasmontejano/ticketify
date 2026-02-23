CREATE TABLE waitlist_notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id   UUID NOT NULL REFERENCES events(id),
  user_id    UUID NOT NULL REFERENCES users(id),
  notified_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at  TIMESTAMPTZ DEFAULT NOW() + INTERVAL '24 hours',
  claimed     BOOLEAN DEFAULT FALSE
);

CREATE INDEX idx_waitlist_notifications_event ON waitlist_notifications(event_id);
CREATE INDEX idx_waitlist_notifications_user ON waitlist_notifications(user_id);
