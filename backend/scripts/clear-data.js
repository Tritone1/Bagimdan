require('dotenv').config();
const db = require('../config/database');

const EXPECTED_DATABASE = 'bagimdan_db';

const quoteIdentifier = (value) => `"${String(value).replace(/"/g, '""')}"`;

async function clearData() {
  const client = await db.getClient();

  try {
    const databaseResult = await client.query('SELECT current_database() AS name');
    const databaseName = databaseResult.rows[0]?.name;
    if (databaseName !== EXPECTED_DATABASE) {
      throw new Error(
        `Refusing to clear "${databaseName}". Expected "${EXPECTED_DATABASE}".`
      );
    }

    const tableResult = await client.query(
      `SELECT tablename
       FROM pg_tables
       WHERE schemaname = 'public'
       ORDER BY tablename`
    );
    const tables = tableResult.rows.map((row) => row.tablename);
    if (tables.length === 0) throw new Error('No public tables were found.');

    await client.query('BEGIN');

    const nonEmptyTables = [];
    let rowsRemoved = 0;
    for (const table of tables) {
      const countResult = await client.query(
        `SELECT COUNT(*)::int AS count FROM public.${quoteIdentifier(table)}`
      );
      const count = countResult.rows[0].count;
      rowsRemoved += count;
      if (count > 0) nonEmptyTables.push({ table, rows: count });
    }

    const tableList = tables
      .map((table) => `public.${quoteIdentifier(table)}`)
      .join(', ');
    await client.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);

    let remainingRows = 0;
    for (const table of tables) {
      const countResult = await client.query(
        `SELECT COUNT(*)::int AS count FROM public.${quoteIdentifier(table)}`
      );
      remainingRows += countResult.rows[0].count;
    }

    if (remainingRows !== 0) {
      throw new Error(`Verification failed: ${remainingRows} rows remain.`);
    }

    await client.query('COMMIT');
    console.log(JSON.stringify({
      database: databaseName,
      tablesPreserved: tables.length,
      rowsRemoved,
      remainingRows,
      clearedTables: nonEmptyTables,
    }, null, 2));
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await db.pool.end();
  }
}

clearData().catch((error) => {
  console.error(`Database clear failed: ${error.message}`);
  process.exitCode = 1;
});
