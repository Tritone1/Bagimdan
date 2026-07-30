const express = require('express');
const router = express.Router();
const db = require('../config/database');

// GET /api/search?q=honey&category=...
router.get('/', async (req, res) => {
  try {
    const { q, category, min_price, max_price, is_organic, sort = 'relevance', page = 1, limit = 20 } = req.query;
    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 20;
    const offset = (safePage - 1) * safeLimit;

    if (!q || q.trim().length < 2) return res.status(400).json({ error: 'Query too short' });

    const params = [`%${q}%`];
    let conditions = ["p.status = 'published'", '(p.name ILIKE $1 OR p.description ILIKE $1)'];
    let idx = 2;

    if (category) { conditions.push(`c.slug = $${idx++}`); params.push(category); }
    if (min_price) {
      if (!Number.isFinite(Number(min_price))) {
        return res.status(400).json({ error: 'min_price must be a number' });
      }
      conditions.push(`p.price >= $${idx++}`);
      params.push(Number(min_price));
    }
    if (max_price) {
      if (!Number.isFinite(Number(max_price))) {
        return res.status(400).json({ error: 'max_price must be a number' });
      }
      conditions.push(`p.price <= $${idx++}`);
      params.push(Number(max_price));
    }
    if (is_organic === 'true') conditions.push('p.is_organic = true');

    const where = 'WHERE ' + conditions.join(' AND ');
    const orderBy = sort === 'price_asc' ? 'p.price ASC'
      : sort === 'price_desc' ? 'p.price DESC'
      : sort === 'rating' ? 'avg_rating DESC'
      : 'p.name ASC';

    const count = await db.query(
      `SELECT COUNT(DISTINCT p.id) FROM products p LEFT JOIN categories c ON c.id=p.category_id ${where}`,
      params
    );

    params.push(safeLimit, offset);
    const { rows } = await db.query(
      `SELECT p.*, c.name as category_name, c.name_az as category_name_az,
              c.name_ru as category_name_ru, c.slug as category_slug,
              fp.farm_name, fp.is_verified,
              COALESCE(AVG(r.rating),0) as avg_rating
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved=true
       ${where}
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name, fp.is_verified
       ORDER BY ${orderBy}
       LIMIT $${idx++} OFFSET $${idx++}`,
      params
    );

    // Save search term for trending
    db.query(
      `INSERT INTO search_logs (query, results_count) VALUES ($1,$2)`,
      [q, parseInt(count.rows[0].count)]
    ).catch(() => {});

    res.json({
      results: rows,
      total: parseInt(count.rows[0].count),
      page: safePage,
      limit: safeLimit,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// GET /api/search/suggestions?q=...
router.get('/suggestions', async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 2) return res.json([]);
  try {
    const { rows } = await db.query(
      `SELECT DISTINCT name FROM products WHERE name ILIKE $1 AND status='published' LIMIT 8`,
      [`${q}%`]
    );
    res.json(rows.map(r => r.name));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// GET /api/search/trending
router.get('/trending', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT query, SUM(results_count) as count FROM search_logs
       WHERE created_at > NOW() - INTERVAL '7 days'
       GROUP BY query ORDER BY count DESC LIMIT 10`
    );
    res.json(rows);
  } catch (err) {
    res.json([]);
  }
});

module.exports = router;
