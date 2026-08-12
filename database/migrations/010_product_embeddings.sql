-- Portable semantic-search storage. Embeddings are JSON arrays so this works
-- on standard PostgreSQL installations without requiring the pgvector extension.

CREATE TABLE IF NOT EXISTS product_embeddings (
  product_id    UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  model         VARCHAR(120) NOT NULL,
  dimensions    INTEGER NOT NULL CHECK (dimensions > 0),
  content_hash  VARCHAR(64) NOT NULL,
  source_text   TEXT NOT NULL,
  embedding     JSONB NOT NULL CHECK (jsonb_typeof(embedding) = 'array'),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_embeddings_model
  ON product_embeddings(model, updated_at DESC);
