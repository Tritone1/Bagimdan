-- Seller email verification and agricultural listing moderation.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  user_id    UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_status_check;
ALTER TABLE products
  ADD CONSTRAINT products_status_check
  CHECK (status IN ('draft','pending_review','published','rejected','archived'));

CREATE TABLE IF NOT EXISTS product_moderation (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  decision            VARCHAR(30) NOT NULL
                      CHECK (decision IN ('approved','rejected','manual_review','error')),
  is_farm_product     BOOLEAN,
  category_matches    BOOLEAN,
  image_matches_text  BOOLEAN,
  confidence          NUMERIC(5,4),
  detected_product    VARCHAR(300),
  suggested_category  VARCHAR(120),
  reason              TEXT NOT NULL,
  model               VARCHAR(100),
  raw_result           JSONB DEFAULT '{}',
  reviewed_by          UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_moderation_product_created
  ON product_moderation(product_id, created_at DESC);

-- Controlled agricultural categories. Sellers cannot create arbitrary categories.
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS name_ru VARCHAR(100);

INSERT INTO categories (name, name_az, name_ru, slug, description, icon, sort_order)
VALUES
  ('Fruits', 'Meyvələr', 'Фрукты', 'fruits', 'Fresh locally grown fruit', 'apple', 1),
  ('Vegetables', 'Tərəvəzlər', 'Овощи', 'vegetables', 'Fresh locally grown vegetables', 'carrot', 2),
  ('Dairy', 'Süd məhsulları', 'Молочные продукты', 'dairy', 'Milk, cheese, yoghurt and other dairy products', 'milk', 3),
  ('Eggs', 'Yumurta', 'Яйца', 'eggs', 'Farm eggs', 'egg', 4),
  ('Honey', 'Bal', 'Мёд', 'honey', 'Honey and bee products', 'honey', 5),
  ('Meat & Poultry', 'Ət və quş əti', 'Мясо и птица', 'meat-poultry', 'Farm-raised meat and poultry', 'meat', 6),
  ('Grains & Legumes', 'Taxıl və paxlalılar', 'Зерновые и бобовые', 'grains-legumes', 'Grains, beans and legumes', 'wheat', 7),
  ('Herbs', 'Göyərtilər', 'Зелень', 'herbs', 'Fresh culinary herbs and greens', 'leaf', 8),
  ('Seeds & Seedlings', 'Toxum və tinglər', 'Семена и саженцы', 'seeds-seedlings', 'Seeds and agricultural seedlings', 'sprout', 9),
  ('Farm Preserves', 'Ferma konservləri', 'Фермерские заготовки', 'farm-preserves', 'Jam, pickles, juice and other farm preserves', 'jar', 10)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  name_az = EXCLUDED.name_az,
  name_ru = EXCLUDED.name_ru,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  is_active = TRUE;
