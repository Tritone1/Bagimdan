-- Remove only records created by the former development seed scripts.
-- User-created listings and accounts are intentionally outside these exact targets.

DELETE FROM products
WHERE slug IN (
     'fresh-whole-milk',
     'homemade-butter',
     'mountain-honey',
     'farm-eggs-12',
     'fresh-tomatoes',
     'lamb-shoulder',
     'walnuts',
     'fresh-mint',
     'village-yogurt',
     'pomegranate'
   );

-- Do not wildcard-delete `demo-*` slugs here. They now belong to the explicit,
-- opt-in interview dataset managed by database/seed-demo.js.

DELETE FROM users
WHERE LOWER(email) IN ('farmer@bagimdan.az', 'buyer@bagimdan.az');

-- This account used a password published in the old seed script. Railway's
-- environment-driven admin bootstrap recreates the configured admin safely.
DELETE FROM users
WHERE LOWER(email) = 'admin@bagimdan.az'
  AND first_name = 'Admin'
  AND last_name = 'Bagimdan';

DELETE FROM pickup_locations
WHERE name = 'Bagimdan Baku Hub'
  AND address = 'Nizami küç. 23, Nərimanov r.';

DELETE FROM subscription_plans
WHERE name IN ('Weekly Veggie Box', 'Monthly Honey Box', 'Bi-weekly Farm Box');

DELETE FROM coupons
WHERE code IN ('WELCOME10', 'FRESH5');
