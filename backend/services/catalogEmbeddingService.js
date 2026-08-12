const crypto = require('crypto');
const { GoogleGenAI } = require('@google/genai');
const db = require('../config/database');

const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
const EMBEDDING_DIMENSIONS = Math.max(
  128,
  Math.min(3072, Number.parseInt(process.env.GEMINI_EMBEDDING_DIMENSIONS || '768', 10) || 768)
);
const MIN_SIMILARITY = Math.max(
  -1,
  Math.min(1, Number.parseFloat(process.env.AI_CHAT_VECTOR_MIN_SIMILARITY || '0.42') || 0.42)
);
const INDEX_BATCH_SIZE = 20;
const MAX_INDEX_PRODUCTS = 250;
const MAX_SOURCE_LENGTH = 5000;
const EMBEDDING_TIMEOUT_MS = 30000;

let catalogSyncPromise = null;

function configuredApiKey() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || /your_|placeholder|dummy|change-me/iu.test(key)) return null;
  return key;
}

function vectorSearchEnabled() {
  return Boolean(configuredApiKey())
    && process.env.AI_CHAT_EXTERNAL_DISABLED !== 'true'
    && process.env.AI_CHAT_VECTOR_SEARCH_DISABLED !== 'true';
}

function buildCatalogDocument(product) {
  return [
    `English name: ${product.name || ''}`,
    `Azerbaijani name: ${product.name_az || ''}`,
    `Russian name: ${product.name_ru || ''}`,
    `Category: ${product.category_name || ''} / ${product.category_name_az || ''} / ${product.category_name_ru || ''}`,
    `Description: ${product.description || ''}`,
    `Farm: ${product.farm_name || ''}`,
    `Location: ${product.farm_location || ''}`,
    `Selling format: ${product.sale_mode || 'RETAIL'}`,
    `Price: ${product.price ?? ''} AZN`,
    `Available stock: ${product.stock_quantity ?? ''}`,
    `Unit: ${product.unit || ''}`,
    `Organic: ${product.is_organic ? 'yes' : 'no'}`,
    `Seasonal: ${product.is_seasonal ? 'yes' : 'no'}`,
  ].join('\n').slice(0, MAX_SOURCE_LENGTH);
}

function contentHash(sourceText) {
  return crypto
    .createHash('sha256')
    .update(`${EMBEDDING_MODEL}:${EMBEDDING_DIMENSIONS}:${sourceText}`)
    .digest('hex');
}

function validVector(value) {
  return Array.isArray(value)
    && value.length === EMBEDDING_DIMENSIONS
    && value.every(item => Number.isFinite(item));
}

function cosineSimilarity(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length || !left.length) {
    return -1;
  }

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftValue = Number(left[index]);
    const rightValue = Number(right[index]);
    if (!Number.isFinite(leftValue) || !Number.isFinite(rightValue)) return -1;
    dotProduct += leftValue * rightValue;
    leftMagnitude += leftValue * leftValue;
    rightMagnitude += rightValue * rightValue;
  }

  if (!leftMagnitude || !rightMagnitude) return -1;
  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

function rankByCosine(products, queryVector, limit = 6, minimumSimilarity = MIN_SIMILARITY) {
  return products
    .map(product => ({
      ...product,
      semantic_score: cosineSimilarity(queryVector, product.embedding),
    }))
    .filter(product => product.semantic_score >= minimumSimilarity)
    .sort((left, right) => right.semantic_score - left.semantic_score)
    .slice(0, Math.max(1, Math.min(limit, 12)));
}

async function embedTexts(texts, taskType) {
  const apiKey = configuredApiKey();
  if (!apiKey) throw new Error('Gemini embeddings are not configured');
  if (!Array.isArray(texts) || !texts.length) return [];

  const ai = new GoogleGenAI({ apiKey });
  const embeddingRequest = ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: texts,
    config: {
      taskType,
      outputDimensionality: EMBEDDING_DIMENSIONS,
    },
  });
  let timeout;
  const response = await Promise.race([
    embeddingRequest,
    new Promise((_, reject) => {
      timeout = setTimeout(
        () => reject(new Error('Gemini embedding request timed out')),
        EMBEDDING_TIMEOUT_MS
      );
    }),
  ]).finally(() => clearTimeout(timeout));
  const vectors = (response.embeddings || []).map(item => item.values || []);
  if (vectors.length !== texts.length || vectors.some(vector => !validVector(vector))) {
    throw new Error('Gemini returned an invalid embedding response');
  }
  return vectors;
}

async function loadPublishedProducts(limit = MAX_INDEX_PRODUCTS) {
  const { rows } = await db.query(
    `SELECT p.id, p.name, p.name_az, p.name_ru, p.description, p.price,
            p.stock_quantity, p.unit, p.sale_mode, p.is_organic, p.is_seasonal,
            c.name AS category_name,
            c.name_az AS category_name_az, c.name_ru AS category_name_ru,
            fp.farm_name, fp.farm_location, pe.model AS embedding_model,
            pe.dimensions AS embedding_dimensions, pe.content_hash
     FROM products p
     LEFT JOIN categories c ON c.id=p.category_id
     LEFT JOIN farmer_profiles fp ON fp.user_id=p.farmer_id
     LEFT JOIN product_embeddings pe ON pe.product_id=p.id
     WHERE p.status='published' AND p.listing_type='SELL'
     ORDER BY p.updated_at DESC
     LIMIT $1`,
    [Math.max(1, Math.min(limit, MAX_INDEX_PRODUCTS))]
  );
  return rows;
}

async function performCatalogEmbeddingSync({ force = false, limit = MAX_INDEX_PRODUCTS } = {}) {
  if (!vectorSearchEnabled()) {
    return { enabled: false, indexed: 0, unchanged: 0, model: EMBEDDING_MODEL };
  }

  const products = await loadPublishedProducts(limit);
  const prepared = products.map(product => {
    const sourceText = buildCatalogDocument(product);
    return { product, sourceText, hash: contentHash(sourceText) };
  });
  const stale = prepared.filter(({ product, hash }) => (
    force
    || product.embedding_model !== EMBEDDING_MODEL
    || Number(product.embedding_dimensions) !== EMBEDDING_DIMENSIONS
    || product.content_hash !== hash
  ));

  for (let offset = 0; offset < stale.length; offset += INDEX_BATCH_SIZE) {
    const batch = stale.slice(offset, offset + INDEX_BATCH_SIZE);
    const vectors = await embedTexts(
      batch.map(item => item.sourceText),
      'RETRIEVAL_DOCUMENT'
    );

    for (let index = 0; index < batch.length; index += 1) {
      const item = batch[index];
      await db.query(
        `INSERT INTO product_embeddings
           (product_id, model, dimensions, content_hash, source_text, embedding)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb)
         ON CONFLICT (product_id) DO UPDATE SET
           model=EXCLUDED.model,
           dimensions=EXCLUDED.dimensions,
           content_hash=EXCLUDED.content_hash,
           source_text=EXCLUDED.source_text,
           embedding=EXCLUDED.embedding,
           updated_at=NOW()`,
        [
          item.product.id,
          EMBEDDING_MODEL,
          EMBEDDING_DIMENSIONS,
          item.hash,
          item.sourceText,
          JSON.stringify(vectors[index]),
        ]
      );
    }
  }

  await db.query(
    `DELETE FROM product_embeddings pe
     WHERE NOT EXISTS (
       SELECT 1 FROM products p
       WHERE p.id=pe.product_id AND p.status='published' AND p.listing_type='SELL'
     )`
  );

  return {
    enabled: true,
    indexed: stale.length,
    unchanged: prepared.length - stale.length,
    total: prepared.length,
    model: EMBEDDING_MODEL,
    dimensions: EMBEDDING_DIMENSIONS,
  };
}

function syncCatalogEmbeddings(options = {}) {
  if (options.force) return performCatalogEmbeddingSync(options);
  if (!catalogSyncPromise) {
    catalogSyncPromise = performCatalogEmbeddingSync(options)
      .finally(() => {
        catalogSyncPromise = null;
      });
  }
  return catalogSyncPromise;
}

function addSemanticFilters(intent, params, conditions) {
  const filters = intent?.filters || {};
  const addParam = value => {
    params.push(value);
    return `$${params.length}`;
  };

  if (filters.wholesale && !filters.retail) conditions.push("p.sale_mode IN ('WHOLESALE','BOTH')");
  if (filters.retail && !filters.wholesale) conditions.push("p.sale_mode IN ('RETAIL','BOTH')");
  if (filters.organic) conditions.push('p.is_organic=true');
  if (filters.seasonal) conditions.push('p.is_seasonal=true');
  if (filters.maxPrice) conditions.push(`p.price <= ${addParam(filters.maxPrice)}`);

  const categorySlugs = [
    ...new Set((intent?.categories || []).flatMap(category => category.slugs || [])),
  ];
  if (categorySlugs.length) {
    conditions.push(`c.slug = ANY(${addParam(categorySlugs)}::text[])`);
  }
}

async function semanticSearchCatalog(message, locale, intent, limit = 6) {
  if (!vectorSearchEnabled() || intent?.filters?.buyRequest) return [];
  await syncCatalogEmbeddings();

  const [queryVector] = await embedTexts([String(message || '').slice(0, 1500)], 'RETRIEVAL_QUERY');
  const params = [EMBEDDING_MODEL, EMBEDDING_DIMENSIONS];
  const conditions = [
    "p.status='published'",
    "p.listing_type='SELL'",
    'pe.model=$1',
    'pe.dimensions=$2',
  ];
  addSemanticFilters(intent, params, conditions);

  const { rows } = await db.query(
    `SELECT p.id, p.name, p.name_az, p.name_ru, p.description, p.price, p.unit,
            p.image_url, p.stock_quantity, p.sale_mode, p.listing_type,
            p.is_organic, p.is_seasonal, c.slug AS category_slug,
            c.name AS category_name, c.name_az AS category_name_az,
            c.name_ru AS category_name_ru, fp.farm_name, fp.farm_location,
            fp.is_verified AS farm_verified, pe.embedding
     FROM product_embeddings pe
     JOIN products p ON p.id=pe.product_id
     LEFT JOIN categories c ON c.id=p.category_id
     LEFT JOIN farmer_profiles fp ON fp.user_id=p.farmer_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.is_featured DESC, p.updated_at DESC
     LIMIT ${MAX_INDEX_PRODUCTS}`,
    params
  );

  return rankByCosine(rows, queryVector, limit)
    .map(({ embedding, ...product }) => ({
      ...product,
      retrieval_source: 'semantic_vector',
      display_name: locale === 'az'
        ? (product.name_az || product.name)
        : locale === 'ru'
          ? (product.name_ru || product.name)
          : product.name,
      link: `/${locale}/products/${product.id}`,
    }));
}

module.exports = {
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS,
  MIN_SIMILARITY,
  buildCatalogDocument,
  contentHash,
  cosineSimilarity,
  rankByCosine,
  semanticSearchCatalog,
  syncCatalogEmbeddings,
  vectorSearchEnabled,
};
