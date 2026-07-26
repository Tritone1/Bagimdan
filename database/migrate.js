require('../backend/node_modules/dotenv').config({ path: require('path').join(__dirname, '../backend/.env') });
const fs = require('fs');
const path = require('path');
const db = require('../backend/config/database');

async function migrate() {
  console.log('🔄 Running database migration...');
  const migrations = [
    path.join(__dirname, 'schema.sql'),
    path.join(__dirname, 'migrations', '001_commerce_features.sql'),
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
