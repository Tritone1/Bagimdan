-- Allow sellers to advertise retail, wholesale, or both purchasing modes.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS sale_mode VARCHAR(20) NOT NULL DEFAULT 'RETAIL';

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_sale_mode_check;
ALTER TABLE products
  ADD CONSTRAINT products_sale_mode_check
  CHECK (sale_mode IN ('RETAIL', 'WHOLESALE', 'BOTH'));

CREATE INDEX IF NOT EXISTS idx_products_sale_mode_status_created
  ON products(sale_mode, status, created_at DESC);
