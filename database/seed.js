require('../backend/node_modules/dotenv').config({ path: require('path').join(__dirname, '../backend/.env') });
const db = require('../backend/config/database');
const bcrypt = require('../backend/node_modules/bcryptjs');

async function seed() {
  const client = await db.getClient();
  console.log('🌱 Seeding Bagimdan database...');

  try {
    await client.query('BEGIN');

    // ─── Categories ────────────────────────────────────────────
    console.log('  → Categories...');
    await client.query(`
      INSERT INTO categories (name, name_az, slug, description, icon, sort_order) VALUES
        ('Dairy',            'Süd məhsulları', 'dairy',      'Fresh milk, cheese, butter, yogurt',     '🥛', 1),
        ('Meat',             'Ət məhsulları',  'meat',       'Beef, chicken, lamb, pork',               '🥩', 2),
        ('Honey & Bee',      'Bal məhsulları', 'honey',      'Honey, propolis, beeswax, royal jelly',   '🍯', 3),
        ('Vegetables',       'Tərəvəzlər',     'vegetables', 'Fresh seasonal vegetables',               '🥕', 4),
        ('Fruits',           'Meyvələr',       'fruits',     'Fresh seasonal fruits',                   '🍎', 5),
        ('Eggs & Poultry',   'Yumurta',        'eggs',       'Farm fresh eggs and poultry',             '🥚', 6),
        ('Grains & Cereals', 'Taxıl',          'grains',     'Wheat, corn, barley, oats',               '🌾', 7),
        ('Herbs & Spices',   'Ot-əncir',       'herbs',      'Fresh and dried herbs and spices',        '🌿', 8),
        ('Nuts & Dried',     'Qoz-fındıq',     'nuts',       'Walnuts, hazelnuts, dried fruits',        '🥜', 9),
        ('Organic',          'Üzvi',           'organic',    'Certified organic farm products',         '✅', 10)
      ON CONFLICT (slug) DO NOTHING
    `);

    // ─── Admin user ────────────────────────────────────────────
    console.log('  → Admin user...');
    const adminHash = await bcrypt.hash('Admin@bagimdan1', 12);
    await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role)
      VALUES ('admin@bagimdan.az', $1, 'Admin', 'Bagimdan', 'admin')
      ON CONFLICT (email) DO NOTHING
    `, [adminHash]);

    // ─── Demo farmer ───────────────────────────────────────────
    console.log('  → Demo farmer...');
    const farmerHash = await bcrypt.hash('Farmer@bagimdan1', 12);
    const farmerResult = await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role, phone)
      VALUES ('farmer@bagimdan.az', $1, 'Anar', 'Məmmədov', 'farmer', '+994501234567')
      ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
      RETURNING id
    `, [farmerHash]);

    let farmerId;
    if (farmerResult.rows[0]) {
      farmerId = farmerResult.rows[0].id;
      await client.query(`
        INSERT INTO farmer_profiles (user_id, farm_name, farm_location, farm_description, is_verified, verified_at)
        VALUES ($1, 'Məmmədov Ailəvi Ferması', 'Şamaxı, Azərbaycan',
          'A family farm in the Shamakhi region producing fresh dairy, honey, and seasonal vegetables since 1990.',
          true, NOW())
        ON CONFLICT DO NOTHING
      `, [farmerId]);
    } else {
      const r = await client.query("SELECT id FROM users WHERE email='farmer@bagimdan.az'");
      farmerId = r.rows[0].id;
    }

    // ─── Demo buyer ────────────────────────────────────────────
    console.log('  → Demo buyer...');
    const buyerHash = await bcrypt.hash('Buyer@bagimdan1', 12);
    await client.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role)
      VALUES ('buyer@bagimdan.az', $1, 'Leyla', 'Əliyeva', 'buyer')
      ON CONFLICT (email) DO NOTHING
    `, [buyerHash]);

    // ─── Sample products ───────────────────────────────────────
    console.log('  → Sample products...');
    const catRes = await client.query('SELECT id, slug FROM categories');
    const catMap = Object.fromEntries(catRes.rows.map(r => [r.slug, r.id]));

    const products = [
      { name: 'Fresh Whole Milk', slug: 'fresh-whole-milk', price: 1.50, unit: 'liter', category: 'dairy', stock: 100, organic: true, description: 'Fresh pasteurized whole milk from grass-fed cows.' },
      { name: 'Homemade Butter', slug: 'homemade-butter', price: 6.00, unit: '250g', category: 'dairy', stock: 50, organic: true, description: 'Churned fresh butter, no additives.' },
      { name: 'Mountain Honey', slug: 'mountain-honey', price: 12.00, unit: 'kg', category: 'honey', stock: 30, organic: true, description: 'Pure mountain honey from Shamakhi highlands.' },
      { name: 'Farm Eggs (12 pack)', slug: 'farm-eggs-12', price: 3.50, unit: 'dozen', category: 'eggs', stock: 80, organic: false, description: 'Free-range brown eggs, collected fresh daily.' },
      { name: 'Fresh Tomatoes', slug: 'fresh-tomatoes', price: 1.20, unit: 'kg', category: 'vegetables', stock: 200, organic: false, seasonal: true, description: 'Ripe juicy field tomatoes, in season.' },
      { name: 'Lamb Shoulder', slug: 'lamb-shoulder', price: 18.00, unit: 'kg', category: 'meat', stock: 20, organic: false, description: 'Tender grass-fed lamb shoulder, cut to order.' },
      { name: 'Walnuts', slug: 'walnuts', price: 8.00, unit: 'kg', category: 'nuts', stock: 60, organic: true, description: 'Freshly harvested local walnuts.' },
      { name: 'Fresh Mint', slug: 'fresh-mint', price: 0.80, unit: 'bunch', category: 'herbs', stock: 150, organic: true, seasonal: true, description: 'Freshly cut aromatic mint.' },
      { name: 'Village Yogurt', slug: 'village-yogurt', price: 2.00, unit: '500g', category: 'dairy', stock: 70, organic: true, description: 'Thick traditional yogurt, set overnight.' },
      { name: 'Pomegranate', slug: 'pomegranate', price: 2.50, unit: 'kg', category: 'fruits', stock: 90, organic: false, seasonal: true, description: 'Sweet Azerbaijani pomegranates.' },
    ];

    for (const p of products) {
      await client.query(`
        INSERT INTO products (farmer_id, category_id, name, slug, description, price, unit, stock_quantity, is_organic, is_seasonal, is_featured, status)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'published')
        ON CONFLICT (slug) DO NOTHING
      `, [farmerId, catMap[p.category], p.name, p.slug, p.description, p.price, p.unit, p.stock, p.organic, p.seasonal || false, Math.random() > 0.6]);
    }

    // ─── Pickup location ───────────────────────────────────────
    console.log('  → Pickup locations...');
    await client.query(`
      INSERT INTO pickup_locations (name, address, city, phone, opening_hours)
      VALUES ('Bagimdan Baku Hub', 'Nizami küç. 23, Nərimanov r.', 'Baku', '+994124001234',
              '{"mon-fri": "09:00-18:00", "sat": "09:00-14:00"}')
      ON CONFLICT DO NOTHING
    `);

    // ─── Subscription plans ────────────────────────────────────
    console.log('  → Subscription plans...');
    await client.query(`
      INSERT INTO subscription_plans (name, name_az, description, price, billing_cycle, features)
      VALUES
        ('Weekly Veggie Box', 'Həftəlik Tərəvəz Qutusu',
         'A curated box of fresh seasonal vegetables every week.',
         12.00, 'weekly',
         '["5-7 fresh vegetables","Seasonal selection","Free delivery","Recipe cards"]'),
        ('Monthly Honey Box', 'Aylıq Bal Qutusu',
         'Artisan honey and bee products delivered monthly.',
         22.00, 'monthly',
         '["2 jars of honey","1 bee product (propolis/beeswax/pollen)","Free delivery"]'),
        ('Bi-weekly Farm Box', 'İki Həftəlik Ferma Qutusu',
         'Mixed box of dairy, eggs, and vegetables every two weeks.',
         25.00, 'biweekly',
         '["Dairy products","Fresh eggs","Seasonal vegetables","Free delivery"]')
      ON CONFLICT DO NOTHING
    `);

    // ─── Sample coupons ────────────────────────────────────────
    console.log('  → Sample coupons...');
    await client.query(`
      INSERT INTO coupons (code, type, amount, minimum_order_amount, usage_limit, expires_at)
      VALUES
        ('WELCOME10', 'percentage', 10, 5.00, 1000, NOW() + INTERVAL '1 year'),
        ('FRESH5', 'fixed_amount', 5, 20.00, 500, NOW() + INTERVAL '6 months')
      ON CONFLICT (code) DO NOTHING
    `);

    await client.query('COMMIT');
    console.log('✅ Seed complete!');
    console.log('\n📋 Test credentials:');
    console.log('  Admin:  admin@bagimdan.az  /  Admin@bagimdan1');
    console.log('  Farmer: farmer@bagimdan.az /  Farmer@bagimdan1');
    console.log('  Buyer:  buyer@bagimdan.az  /  Buyer@bagimdan1');
    console.log('\n🎟️  Test coupons: WELCOME10 (10%), FRESH5 (₼5 off ₼20+)');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    process.exit(0);
  }
}

seed();
