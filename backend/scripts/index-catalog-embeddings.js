require('dotenv').config();
const db = require('../config/database');
const { syncCatalogEmbeddings } = require('../services/catalogEmbeddingService');

async function run() {
  try {
    const result = await syncCatalogEmbeddings({ force: process.argv.includes('--force') });
    if (!result.enabled) throw new Error('Gemini vector search is not configured or is disabled');
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await db.pool.end();
  }
}

run().catch(error => {
  console.error(`Catalogue embedding index failed: ${error.message}`);
  process.exitCode = 1;
});
