require('dotenv').config();
const db = require('../config/database');

async function checkDatabase() {
  const info = await db.query(
    "SELECT current_database() AS database, current_setting('server_version') AS version"
  );
  const tableCount = await db.query(
    `SELECT COUNT(*)::int AS count
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
  );
  const certifications = await db.query(
    `SELECT COALESCE(jsonb_typeof(certifications), 'null') AS type, COUNT(*)::int AS count
     FROM farmer_profiles
     GROUP BY 1
     ORDER BY 1`
  );
  const planFeatures = await db.query(
    `SELECT COALESCE(jsonb_typeof(features), 'null') AS type, COUNT(*)::int AS count
     FROM subscription_plans
     GROUP BY 1
     ORDER BY 1`
  );
  const auditArtifacts = await db.query(
    `SELECT
       (SELECT COUNT(*)::int FROM users WHERE email LIKE 'audit-%@bagimdan.test') AS users,
       (SELECT COUNT(*)::int FROM products WHERE name LIKE 'Audit %') AS products`
  );

  console.log(JSON.stringify({
    database: info.rows[0],
    tables: tableCount.rows[0].count,
    certifications: certifications.rows,
    planFeatures: planFeatures.rows,
    auditArtifacts: auditArtifacts.rows[0],
  }, null, 2));
}

checkDatabase()
  .catch((error) => {
    console.error(`Database check failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => db.pool.end());
