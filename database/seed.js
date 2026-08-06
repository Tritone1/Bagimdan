require('../backend/node_modules/dotenv').config({
  path: require('path').join(__dirname, '../backend/.env'),
});
const db = require('../backend/config/database');

async function seed() {
  try {
    // Reference categories and schema changes are managed by database migrations.
    // Production startup deliberately creates no users, listings, coupons, plans,
    // pickup locations, or other demonstration records.
    await db.query('SELECT 1');
    console.log('Seed complete: no demonstration data was created.');
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
}

seed();
