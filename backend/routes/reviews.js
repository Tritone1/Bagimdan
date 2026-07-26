const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// POST /api/reviews
router.post('/', authenticate, async (req, res) => {
  const { product_id, rating, title, review } = req.body;
  if (!product_id || !rating) return res.status(400).json({ error: 'product_id and rating required' });
  const parsedRating = Number(rating);
  if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    return res.status(400).json({ error: 'Rating must be a whole number from 1 to 5' });
  }

  try {
    // Check if verified purchase
    const purchase = await db.query(
      `SELECT oi.id FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.product_id=$1 AND o.user_id=$2 AND o.status='delivered'
       LIMIT 1`,
      [product_id, req.user.id]
    );

    const { rows } = await db.query(
      `INSERT INTO product_reviews (product_id, user_id, rating, title, review, is_verified_purchase)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (product_id, user_id) DO UPDATE
         SET rating=$3, title=$4, review=$5, updated_at=NOW()
       RETURNING *`,
      [product_id, req.user.id, parsedRating, title || null, review || null, !!purchase.rows[0]]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

// GET /api/reviews/:productId
router.get('/:productId', async (req, res) => {
  try {
    const parsedPage = Number.parseInt(req.query.page, 10);
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 10;
    const offset = (page - 1) * limit;

    const { rows } = await db.query(
      `SELECT r.*, u.first_name || ' ' || u.last_name as reviewer_name
       FROM product_reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1 AND r.is_approved = true
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.params.productId, limit, offset]
    );

    const stats = await db.query(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as total,
              COUNT(*) FILTER (WHERE rating=5) as five_star,
              COUNT(*) FILTER (WHERE rating=4) as four_star,
              COUNT(*) FILTER (WHERE rating=3) as three_star,
              COUNT(*) FILTER (WHERE rating=2) as two_star,
              COUNT(*) FILTER (WHERE rating=1) as one_star
       FROM product_reviews WHERE product_id=$1 AND is_approved=true`,
      [req.params.productId]
    );

    res.json({ reviews: rows, stats: stats.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// DELETE /api/reviews/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT user_id FROM product_reviews WHERE id=$1',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Review not found' });
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not your review' });
    }
    await db.query('DELETE FROM product_reviews WHERE id=$1', [req.params.id]);
    res.json({ message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

module.exports = router;
