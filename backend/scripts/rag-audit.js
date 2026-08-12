const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  buildCatalogDocument,
  contentHash,
  cosineSimilarity,
  rankByCosine,
} = require('../services/catalogEmbeddingService');

assert.strictEqual(EMBEDDING_MODEL, 'gemini-embedding-001');
assert.strictEqual(EMBEDDING_DIMENSIONS, 768);
assert(Math.abs(cosineSimilarity([1, 0], [1, 0]) - 1) < 1e-10);
assert(Math.abs(cosineSimilarity([1, 0], [0, 1])) < 1e-10);
assert(Math.abs(cosineSimilarity([1, 0], [-1, 0]) + 1) < 1e-10);
assert.strictEqual(cosineSimilarity([1], [1, 0]), -1);

const ranked = rankByCosine([
  { id: 'honey', embedding: [0.95, 0.05] },
  { id: 'potato', embedding: [0.1, 0.9] },
  { id: 'jam', embedding: [0.8, 0.2] },
], [1, 0], 2, 0);
assert.deepStrictEqual(ranked.map(item => item.id), ['honey', 'jam']);

const product = {
  name: 'Raw Mountain Honey',
  name_az: 'TÉ™bii daÄŸ balÄ±',
  name_ru: 'Ğ“Ğ¾Ñ€Ğ½Ñ‹Ğ¹ Ğ¼Ñ‘Ğ´',
  category_name: 'Honey',
  category_name_az: 'Bal',
  category_name_ru: 'ĞœÑ‘Ğ´',
  description: 'Raw wildflower honey for breakfast.',
  farm_name: 'ÅamaxÄ± YaÅŸÄ±l Ferma',
  farm_location: 'ÅamaxÄ±',
  sale_mode: 'BOTH',
  unit: 'kg',
  is_organic: true,
  is_seasonal: false,
};
const document = buildCatalogDocument(product);
assert(document.includes('Raw Mountain Honey'));
assert(document.includes('TÉ™bii daÄŸ balÄ±'));
assert(document.includes('ÅamaxÄ±'));
assert.strictEqual(contentHash(document), contentHash(document));
assert.notStrictEqual(contentHash(document), contentHash(`${document}\nchanged`));

const migration = fs.readFileSync(
  path.join(__dirname, '../../database/migrations/010_product_embeddings.sql'),
  'utf8'
);
assert(/CREATE TABLE IF NOT EXISTS product_embeddings/iu.test(migration));
assert(/embedding\s+JSONB/iu.test(migration));

const chatRoute = fs.readFileSync(path.join(__dirname, '../routes/aiChat.js'), 'utf8');
assert(/semanticSearchCatalog/iu.test(chatRoute));
assert(/strategy:\s*'semantic_rag'/iu.test(chatRoute));

console.log('RAG audit passed: embedding documents, cosine ranking, persistence, and semantic fallback are wired.');
