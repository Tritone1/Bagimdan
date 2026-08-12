-- ═══════════════════════════════════════════════════════════════
-- Bagimdan Farmers Marketplace — Database Schema
-- PostgreSQL 14+
-- ═══════════════════════════════════════════════════════════════

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Users & Auth ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  phone         VARCHAR(30),
  role          VARCHAR(20) NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer','farmer','admin')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified_at TIMESTAMPTZ,
  preferences   JSONB DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  user_id    UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Farmer Profiles ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS farmer_profiles (
  user_id          UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  farm_name        VARCHAR(200) NOT NULL,
  farm_location    VARCHAR(300),
  farm_description TEXT,
  farm_bio         TEXT,
  profile_image    VARCHAR(500),
  certifications   JSONB DEFAULT '[]',
  opening_hours    JSONB DEFAULT '{}',
  social_media     JSONB DEFAULT '{}',
  is_verified      BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at      TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Categories ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(100) UNIQUE NOT NULL,
  name_az     VARCHAR(100),
  name_ru     VARCHAR(100),
  slug        VARCHAR(120) UNIQUE NOT NULL,
  description TEXT,
  image_url   VARCHAR(500),
  icon        VARCHAR(50),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Products ───────────────────────────────────────────────────
DO $$
BEGIN
  CREATE TYPE listing_type AS ENUM ('SELL', 'BUY');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS products (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  farmer_id        UUID REFERENCES users(id) ON DELETE CASCADE,
  buyer_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  listing_type     listing_type NOT NULL DEFAULT 'SELL',
  category_id      UUID REFERENCES categories(id) ON DELETE SET NULL,
  name             VARCHAR(300) NOT NULL,
  name_az          VARCHAR(300),
  name_ru          VARCHAR(300),
  slug             VARCHAR(320) UNIQUE NOT NULL,
  description      TEXT,
  price            NUMERIC(10,2) CHECK (price >= 0),
  sale_price       NUMERIC(10,2),
  sku              VARCHAR(100),
  stock_quantity   INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  unit             VARCHAR(30) NOT NULL DEFAULT 'kg',   -- kg, liter, piece, dozen, etc.
  sale_mode        VARCHAR(20) NOT NULL DEFAULT 'RETAIL'
                   CHECK (sale_mode IN ('RETAIL','WHOLESALE','BOTH')),
  weight           NUMERIC(8,3),
  image_url        VARCHAR(500),
  is_organic       BOOLEAN NOT NULL DEFAULT FALSE,
  is_seasonal      BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured      BOOLEAN NOT NULL DEFAULT FALSE,
  harvest_date     DATE,
  expiry_date      DATE,
  available_from   DATE,
  available_until  DATE,
  status           VARCHAR(20) NOT NULL DEFAULT 'published'
                   CHECK (status IN ('draft','pending_review','published','rejected','archived')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT products_listing_owner_check CHECK (
    (listing_type = 'SELL' AND farmer_id IS NOT NULL AND buyer_id IS NULL)
    OR
    (listing_type = 'BUY' AND buyer_id IS NOT NULL AND farmer_id IS NULL)
  )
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

CREATE TABLE IF NOT EXISTS product_images (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url   VARCHAR(500) NOT NULL,
  alt_text    VARCHAR(200),
  is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id           UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating               SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title                VARCHAR(200),
  review               TEXT,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, user_id)
);

-- ─── Cart ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cart_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- ─── Orders ─────────────────────────────────────────────────────
-- Coupons must exist before orders because orders.coupon_id references this table.
CREATE TABLE IF NOT EXISTS coupons (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code                 VARCHAR(50) UNIQUE NOT NULL,
  type                 VARCHAR(20) NOT NULL CHECK (type IN ('percentage','fixed_amount')),
  amount               NUMERIC(10,2) NOT NULL,
  minimum_order_amount NUMERIC(10,2),
  usage_limit          INTEGER,
  used_count           INTEGER NOT NULL DEFAULT 0,
  expires_at           TIMESTAMPTZ,
  is_active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  user_id    UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS orders (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES users(id),
  order_number     VARCHAR(50) UNIQUE NOT NULL,
  status           VARCHAR(30) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','processing','shipped','delivered','cancelled','refunded')),
  payment_status   VARCHAR(30) NOT NULL DEFAULT 'unpaid'
                   CHECK (payment_status IN ('unpaid','paid','refunded','failed')),
  payment_method   VARCHAR(30) NOT NULL DEFAULT 'stripe',
  delivery_type    VARCHAR(20) NOT NULL DEFAULT 'delivery'
                   CHECK (delivery_type IN ('delivery','pickup')),
  subtotal         NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount         NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipping_cost    NUMERIC(10,2) NOT NULL DEFAULT 0,
  total            NUMERIC(10,2) NOT NULL DEFAULT 0,
  coupon_id        UUID REFERENCES coupons(id) ON DELETE SET NULL,
  shipping_address JSONB,
  billing_address  JSONB,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id     UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(300) NOT NULL,
  product_sku  VARCHAR(100),
  price        NUMERIC(10,2) NOT NULL,
  quantity     INTEGER NOT NULL,
  total        NUMERIC(10,2) NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id       UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  transaction_id VARCHAR(200) NOT NULL,
  payment_method VARCHAR(30) NOT NULL DEFAULT 'stripe',
  amount         NUMERIC(10,2) NOT NULL,
  currency       VARCHAR(10) NOT NULL DEFAULT 'AZN',
  status         VARCHAR(30) NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','succeeded','failed','cancelled','refunded')),
  gateway_data   JSONB,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Coupons ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coupons (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code                 VARCHAR(50) UNIQUE NOT NULL,
  type                 VARCHAR(20) NOT NULL CHECK (type IN ('percentage','fixed_amount')),
  amount               NUMERIC(10,2) NOT NULL,
  minimum_order_amount NUMERIC(10,2),
  usage_limit          INTEGER,
  used_count           INTEGER NOT NULL DEFAULT 0,
  expires_at           TIMESTAMPTZ,
  is_active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Promotions ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS promotions (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                    VARCHAR(200) NOT NULL,
  description             TEXT,
  promotion_type          VARCHAR(50) NOT NULL,
  discount_value          NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_type           VARCHAR(20) NOT NULL DEFAULT 'percentage',
  applicable_category_ids JSONB DEFAULT '[]',
  start_date              TIMESTAMPTZ,
  end_date                TIMESTAMPTZ,
  is_active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Wishlist ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlist_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- ─── Pickup Locations ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pickup_locations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(200) NOT NULL,
  address       VARCHAR(400) NOT NULL,
  city          VARCHAR(100),
  phone         VARCHAR(30),
  opening_hours JSONB DEFAULT '{}',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_pickups (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES pickup_locations(id),
  pickup_date DATE,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','ready','picked_up','cancelled')),
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Subscriptions ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscription_plans (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name           VARCHAR(200) NOT NULL,
  name_az        VARCHAR(200),
  description    TEXT,
  price          NUMERIC(10,2) NOT NULL,
  billing_cycle  VARCHAR(20) NOT NULL DEFAULT 'weekly'
                 CHECK (billing_cycle IN ('weekly','biweekly','monthly')),
  features       JSONB DEFAULT '[]',
  image_url      VARCHAR(500),
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id           UUID NOT NULL REFERENCES subscription_plans(id),
  status            VARCHAR(20) NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','paused','cancelled')),
  next_billing_date DATE,
  cancelled_at      TIMESTAMPTZ,
  delivery_address  JSONB,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Notifications ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(50) NOT NULL,
  title      VARCHAR(200) NOT NULL,
  message    TEXT,
  data       JSONB DEFAULT '{}',
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS back_in_stock_subscriptions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id        UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  email             VARCHAR(255) NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  notification_sent BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- ─── Search Logs ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS search_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query         VARCHAR(300) NOT NULL,
  results_count INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── AI Chat History ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ai_chat_history (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_message TEXT NOT NULL,
  ai_response  TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Semantic catalogue index used by the AI assistant. JSONB keeps the schema
-- deployable on Railway's standard PostgreSQL image without pgvector.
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

-- ─── Indexes ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_products_farmer ON products(farmer_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_buy_request_responses_request
  ON buy_request_responses(buy_request_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buy_request_responses_seller
  ON buy_request_responses(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_name_search ON products USING gin(to_tsvector('english', name || ' ' || COALESCE(description,'')));
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlist_items(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_search_logs_created ON search_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_product_embeddings_model
  ON product_embeddings(model, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_refresh_sessions_user_active
  ON refresh_sessions(user_id, expires_at)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_refresh_sessions_expiry ON refresh_sessions(expires_at);
