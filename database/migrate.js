require('../backend/node_modules/dotenv').config({ path: require('path').join(__dirname, '../backend/.env') });
const fs = require('fs');
const path = require('path');
const db = require('../backend/config/database');

async function migrate() {
  console.log('🔄 Running database migration...');
  const migrations = [
    path.join(__dirname, 'schema.sql'),
    path.join(__dirname, 'migrations', '001_commerce_features.sql'),
    path.join(__dirname, 'migrations', '002_auth_and_product_moderation.sql'),
    path.join(__dirname, 'migrations', '003_refresh_sessions.sql'),
    path.join(__dirname, 'migrations', '004_hash_password_reset_tokens.sql'),
    path.join(__dirname, 'migrations', '005_russian_category_names.sql'),
    path.join(__dirname, 'migrations', '006_buy_requests.sql'),
    path.join(__dirname, 'migrations', '007_product_sale_mode.sql'),
    path.join(__dirname, 'migrations', '008_product_localized_names.sql'),
    path.join(__dirname, 'migrations', '009_remove_demo_data.sql'),
    path.join(__dirname, 'migrations', '010_product_embeddings.sql'),
  ];
  try {
    for (const migration of migrations) {
      const sql = fs.readFileSync(migration, 'utf8');
      await db.query(sql);
      console.log(`  applied ${path.basename(migration)}`);
    }
    console.log('✅ Migration complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  }
}

migrate();
