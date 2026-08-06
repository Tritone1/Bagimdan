ALTER TABLE products
  ADD COLUMN IF NOT EXISTS name_az VARCHAR(300),
  ADD COLUMN IF NOT EXISTS name_ru VARCHAR(300);

COMMENT ON COLUMN products.name_az IS 'Optional Azerbaijani display name for localized marketplace views';
COMMENT ON COLUMN products.name_ru IS 'Optional Russian display name for localized marketplace views';
