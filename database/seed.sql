-- Bagimdan Database Seed Data
-- Insert initial data for development/testing

-- Categories
INSERT INTO categories (name, name_az, slug, description, icon, sort_order) VALUES
  ('Dairy', 'Süd məhsulları', 'dairy', 'Fresh milk, cheese, butter, yogurt', '🥛', 1),
  ('Vegetables', 'Tərəvəzlər', 'vegetables', 'Fresh seasonal vegetables', '🥕', 2),
  ('Fruits', 'Meyvələr', 'fruits', 'Fresh seasonal fruits', '🍎', 3),
  ('Meat', 'Ət məhsulları', 'meat', 'Beef, chicken, lamb, pork', '🥩', 4),
  ('Honey & Bee', 'Bal məhsulları', 'honey', 'Honey, propolis, beeswax, royal jelly', '🍯', 5),
  ('Eggs & Poultry', 'Yumurta', 'eggs', 'Farm fresh eggs and poultry', '🥚', 6),
  ('Grains & Cereals', 'Taxıl', 'grains', 'Wheat, corn, barley, oats', '🌾', 7),
  ('Herbs & Spices', 'Ot-əncir', 'herbs', 'Fresh and dried herbs and spices', '🌿', 8),
  ('Nuts & Dried', 'Qoz-fındıq', 'nuts', 'Walnuts, hazelnuts, dried fruits', '🥜', 9),
  ('Organic', 'Üzvi', 'organic', 'Certified organic farm products', '✅', 10)
ON CONFLICT DO NOTHING;

-- Admin User
INSERT INTO users (email, password_hash, first_name, last_name, role, is_active) 
VALUES ('admin@bagimdan.az', '$2a$12$abcdefghijklmnopqrstuvwxyz', 'Admin', 'Bagimdan', 'admin', true)
ON CONFLICT DO NOTHING;

-- Demo Farmer User  
INSERT INTO users (email, password_hash, first_name, last_name, phone, role, is_active)
VALUES ('farmer@bagimdan.az', '$2a$12$abcdefghijklmnopqrstuvwxyz', 'Anar', 'Məmmədov', '+994501234567', 'farmer', true)
ON CONFLICT DO NOTHING;

-- Farmer Profile
INSERT INTO farmer_profiles (user_id, farm_name, farm_location, farm_description, is_verified, verified_at)
SELECT id, 'Anar Farm', 'Absheron Region', 'Organic vegetables and fruits', true, NOW()
FROM users WHERE email = 'farmer@bagimdan.az'
ON CONFLICT DO NOTHING;

-- Sample Products
INSERT INTO products (farmer_id, category_id, name, slug, description, price, stock_quantity, unit, is_organic, is_featured, status)
SELECT 
  u.id,
  c.id,
  'Fresh Tomatoes',
  'fresh-tomatoes',
  'Locally grown fresh tomatoes',
  1.20,
  100,
  'kg',
  true,
  true,
  'published'
FROM users u, categories c
WHERE u.email = 'farmer@bagimdan.az' AND c.slug = 'vegetables'
ON CONFLICT DO NOTHING;

-- Verify data
SELECT COUNT(*) as categories FROM categories;
SELECT COUNT(*) as users FROM users;
SELECT COUNT(*) as products FROM products;
