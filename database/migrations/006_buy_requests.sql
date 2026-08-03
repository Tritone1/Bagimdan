-- Two-sided marketplace: buyers can publish requests and sellers can answer them.

DO $$
BEGIN
  CREATE TYPE listing_type AS ENUM ('SELL', 'BUY');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS listing_type listing_type NOT NULL DEFAULT 'SELL',
  ADD COLUMN IF NOT EXISTS buyer_id UUID REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE products
  ALTER COLUMN farmer_id DROP NOT NULL,
  ALTER COLUMN price DROP NOT NULL;

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_listing_owner_check;
ALTER TABLE products
  ADD CONSTRAINT products_listing_owner_check CHECK (
    (listing_type = 'SELL' AND farmer_id IS NOT NULL AND buyer_id IS NULL)
    OR
    (listing_type = 'BUY' AND buyer_id IS NOT NULL AND farmer_id IS NULL)
  );

CREATE TABLE IF NOT EXISTS buy_request_responses (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  buy_request_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  seller_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id      UUID REFERENCES products(id) ON DELETE SET NULL,
  quote_price     NUMERIC(10,2) CHECK (quote_price > 0),
  message         TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status          VARCHAR(20) NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active','accepted','declined','withdrawn')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (buy_request_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_products_buyer ON products(buyer_id);
CREATE INDEX IF NOT EXISTS idx_products_type_status_created
  ON products(listing_type, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buy_request_responses_request
  ON buy_request_responses(buy_request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buy_request_responses_seller
  ON buy_request_responses(seller_id, created_at DESC);
