-- Revocable, rotating refresh-token sessions.

CREATE TABLE IF NOT EXISTS refresh_sessions (
  id                       UUID PRIMARY KEY,
  user_id                  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  current_token_hash       VARCHAR(64) NOT NULL UNIQUE,
  previous_token_hash      VARCHAR(64),
  previous_valid_until     TIMESTAMPTZ,
  expires_at               TIMESTAMPTZ NOT NULL,
  user_agent               VARCHAR(500),
  ip_address               VARCHAR(64),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at               TIMESTAMPTZ,
  revoke_reason            VARCHAR(50)
);

CREATE INDEX IF NOT EXISTS idx_refresh_sessions_user_active
  ON refresh_sessions(user_id, expires_at)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_refresh_sessions_expiry
  ON refresh_sessions(expires_at);
