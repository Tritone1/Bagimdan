-- Store only SHA-256 hashes of password-reset tokens.
-- Existing pending reset links are intentionally invalidated.

ALTER TABLE password_reset_tokens
  ADD COLUMN IF NOT EXISTS token_hash VARCHAR(64);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema='public'
      AND table_name='password_reset_tokens'
      AND column_name='token'
  ) THEN
    DELETE FROM password_reset_tokens;
    ALTER TABLE password_reset_tokens DROP COLUMN token;
  END IF;
END
$$;

ALTER TABLE password_reset_tokens
  ALTER COLUMN token_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_tokens_hash
  ON password_reset_tokens(token_hash);
