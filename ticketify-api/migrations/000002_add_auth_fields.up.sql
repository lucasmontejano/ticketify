-- Auth columns on users
CREATE TYPE user_role AS ENUM ('BUYER', 'ORGANIZER', 'ADMIN');
ALTER TABLE users ADD COLUMN name VARCHAR(255) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN cpf VARCHAR(11) UNIQUE;
ALTER TABLE users ADD COLUMN role user_role DEFAULT 'BUYER';
ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN locked_until TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN registration_ip VARCHAR(45);
ALTER TABLE users ADD COLUMN registration_user_agent TEXT;

-- Login history for forensic analysis + pattern detection
CREATE TABLE login_attempts (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id),
  email      VARCHAR(255) NOT NULL,
  ip         VARCHAR(45) NOT NULL,
  user_agent TEXT,
  success    BOOLEAN NOT NULL,
  fail_reason VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_login_attempts_ip ON login_attempts(ip);
CREATE INDEX idx_login_attempts_email ON login_attempts(email);
CREATE INDEX idx_login_attempts_created_at ON login_attempts(created_at);
CREATE INDEX idx_login_attempts_user_id ON login_attempts(user_id);
CREATE INDEX idx_users_cpf ON users(cpf);
CREATE INDEX idx_users_registration_ip ON users(registration_ip);
