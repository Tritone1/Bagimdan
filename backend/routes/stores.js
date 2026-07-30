const express = require('express');
const router = express.Router();
const db = require('../config/database');

// GET /api/stores — public list of farms
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 20;
    const offset = (safePage - 1) * safeLimit;

    let conditions = ['fp.is_verified = true', 'u.is_active = true'];
    const params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(fp.farm_name ILIKE $${idx} OR fp.farm_location ILIKE $${idx})`);
      params.push(`%${search}%`); idx++;
    }

    const where = 'WHERE ' + conditions.join(' AND ');
    params.push(safeLimit, offset);

    const { rows } = await db.query(
      `SELECT fp.user_id, fp.farm_name, fp.farm_location, fp.farm_description,
              fp.profile_image, fp.certifications,
              COUNT(DISTINCT p.id) as product_count,
              COALESCE(AVG(r.rating), 0) as avg_rating
       FROM farmer_profiles fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN products p ON p.farmer_id = fp.user_id AND p.status = 'published'
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       ${where}
       GROUP BY fp.user_id, fp.farm_name, fp.farm_location, fp.farm_description, fp.profile_image, fp.certifications
       ORDER BY avg_rating DESC, product_count DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch farms' });
  }
});

// GET /api/stores/:userId — public farm profile
router.get('/:userId', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT fp.*, u.first_name || ' ' || u.last_name as owner_name,
              u.email as contact_email, u.phone as contact_phone,
              COUNT(DISTINCT p.id) as product_count,
              COALESCE(AVG(r.rating), 0) as avg_rating,
              COUNT(DISTINCT r.id) as review_count
       FROM farmer_profiles fp
       JOIN users u ON u.id = fp.user_id
       LEFT JOIN products p ON p.farmer_id = fp.user_id AND p.status = 'published'
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       WHERE fp.user_id = $1 AND fp.is_verified = true
       GROUP BY fp.user_id, u.first_name, u.last_name, u.email, u.phone`,
      [req.params.userId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Farm not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch farm profile' });
  }
});

module.exports = router;
