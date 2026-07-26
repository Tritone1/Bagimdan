-- Additive commerce feature migration for Bagimdan.
-- Safe to run repeatedly on PostgreSQL 17+.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS manage_stock BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS inventory (
  product_id UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO inventory (product_id, quantity)
SELECT id, stock_quantity FROM products
ON CONFLICT (product_id) DO UPDATE SET quantity = EXCLUDED.quantity;

CREATE OR REPLACE FUNCTION sync_product_inventory()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO inventory (product_id, quantity, updated_at)
  VALUES (NEW.id, NEW.stock_quantity, NOW())
  ON CONFLICT (product_id)
  DO UPDATE SET quantity = EXCLUDED.quantity, updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_sync_inventory ON products;
CREATE TRIGGER products_sync_inventory
AFTER INSERT OR UPDATE OF stock_quantity ON products
FOR EACH ROW EXECUTE FUNCTION sync_product_inventory();

CREATE TABLE IF NOT EXISTS inventory_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity_before INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL,
  change_reason VARCHAR(100) NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gift_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(50) UNIQUE NOT NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  balance NUMERIC(10,2) NOT NULL CHECK (balance >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'AZN',
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','redeemed','cancelled','expired')),
  purchased_by UUID REFERENCES users(id) ON DELETE SET NULL,
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  purchased_email VARCHAR(255),
  redeem_by_date TIMESTAMPTZ,
  redeemed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ,
  recipient_email VARCHAR(255),
  recipient_name VARCHAR(100),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gift_card_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gift_card_id UUID NOT NULL REFERENCES gift_cards(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  amount_used NUMERIC(10,2) NOT NULL CHECK (amount_used > 0),
  transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('redemption','refund')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pre_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  expected_date DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','notified','fulfilled','cancelled')),
  priority VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal','high')),
  pre_order_price NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notified_at TIMESTAMPTZ,
  fulfilled_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS back_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expected_restock DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','notified','restocked','cancelled')),
  priority_position INTEGER,
  fulfillment_order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  notified_at TIMESTAMPTZ,
  fulfilled_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pre_order_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pre_order_id UUID REFERENCES pre_orders(id) ON DELETE CASCADE,
  back_order_id UUID REFERENCES back_orders(id) ON DELETE CASCADE,
  notification_type VARCHAR(50),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_to_email VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'sent' CHECK (status IN ('pending','sent','failed')),
  CHECK (pre_order_id IS NOT NULL OR back_order_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS customer_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  discount_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  min_annual_purchase NUMERIC(12,2) NOT NULL DEFAULT 0,
  tier_level INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_group_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES customer_groups(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  annual_purchase_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, group_id)
);

CREATE TABLE IF NOT EXISTS group_pricing_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID NOT NULL REFERENCES customer_groups(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sale_price NUMERIC(10,2),
  discount_percentage NUMERIC(5,2),
  min_quantity INTEGER NOT NULL DEFAULT 1,
  max_quantity INTEGER,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (group_id, product_id, min_quantity)
);

CREATE TABLE IF NOT EXISTS group_benefits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID NOT NULL REFERENCES customer_groups(id) ON DELETE CASCADE,
  benefit_type VARCHAR(50) NOT NULL
    CHECK (benefit_type IN ('free_shipping','extended_returns','priority_support','early_access','custom')),
  benefit_value VARCHAR(255),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_bundles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  bundle_price NUMERIC(10,2) NOT NULL,
  discount_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bundle_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bundle_id UUID NOT NULL REFERENCES product_bundles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (bundle_id, product_id)
);

CREATE TABLE IF NOT EXISTS product_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  recommended_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  recommendation_type VARCHAR(50) NOT NULL CHECK (recommendation_type IN ('cross_sell','upsell','related')),
  score NUMERIC(4,3) NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, recommended_product_id, recommendation_type)
);

CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_name VARCHAR(100) NOT NULL,
  sku VARCHAR(100) UNIQUE,
  price_adjustment NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  attributes JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promotion_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (promotion_id, product_id)
);

CREATE TABLE IF NOT EXISTS popular_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  view_count INTEGER NOT NULL DEFAULT 0,
  purchase_count INTEGER NOT NULL DEFAULT 0,
  rating_score NUMERIC(3,2) NOT NULL DEFAULT 0,
  popularity_score NUMERIC(10,2) NOT NULL DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS returns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rma_number VARCHAR(80) NOT NULL UNIQUE,
  reason TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested','approved','rejected','in_transit','received','refund_pending','refunded')),
  items JSONB NOT NULL DEFAULT '[]',
  refund_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  refund_method VARCHAR(50),
  notes TEXT,
  return_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS review_moderation_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_review_id UUID NOT NULL UNIQUE REFERENCES product_reviews(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','spam')),
  moderation_note TEXT,
  moderated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION enqueue_product_review()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO review_moderation_queue (product_review_id)
  VALUES (NEW.id)
  ON CONFLICT (product_review_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS product_reviews_enqueue_moderation ON product_reviews;
CREATE TRIGGER product_reviews_enqueue_moderation
AFTER INSERT ON product_reviews
FOR EACH ROW EXECUTE FUNCTION enqueue_product_review();

INSERT INTO review_moderation_queue (product_review_id)
SELECT id FROM product_reviews WHERE is_approved = FALSE
ON CONFLICT (product_review_id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_inventory_history_product ON inventory_history(product_id);
CREATE INDEX IF NOT EXISTS idx_pre_orders_user ON pre_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_pre_orders_product ON pre_orders(product_id);
CREATE INDEX IF NOT EXISTS idx_back_orders_order ON back_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_customer_group_members_user ON customer_group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_pricing_rules_product ON group_pricing_rules(product_id);
CREATE INDEX IF NOT EXISTS idx_product_recommendations_product ON product_recommendations(product_id);
CREATE INDEX IF NOT EXISTS idx_returns_user ON returns(user_id);
CREATE INDEX IF NOT EXISTS idx_returns_status ON returns(status);
CREATE INDEX IF NOT EXISTS idx_review_moderation_status ON review_moderation_queue(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pickup_locations_name_unique ON pickup_locations(name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_plans_name_unique ON subscription_plans(name);
