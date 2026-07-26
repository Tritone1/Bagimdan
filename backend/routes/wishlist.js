const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// GET /api/wishlist
router.get('/', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT wi.id, wi.created_at, p.id as product_id, p.name, p.price, p.sale_price,
              p.image_url, p.stock_quantity, p.unit, fp.farm_name
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       WHERE wi.user_id = $1
       ORDER BY wi.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch wishlist' });
  }
});

// POST /api/wishlist/add
router.post('/add', authenticate, async (req, res) => {
  const { product_id } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id required' });
  try {
    const product = await db.query(
      "SELECT id FROM products WHERE id = $1 AND status = 'published'",
      [product_id]
    );
    if (!product.rows[0]) {
      return res.status(404).json({ error: 'Product not found or unavailable' });
    }
    await db.query(
      'INSERT INTO wishlist_items (user_id, product_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.user.id, product_id]
    );
    res.json({ message: 'Added to wishlist' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add to wishlist' });
  }
});

// DELETE /api/wishlist/remove/:productId
router.delete('/remove/:productId', authenticate, async (req, res) => {
  try {
    await db.query('DELETE FROM wishlist_items WHERE user_id=$1 AND product_id=$2', [req.user.id, req.params.productId]);
    res.json({ message: 'Removed from wishlist' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove from wishlist' });
  }
});

// GET /api/wishlist/check/:productId
router.get('/check/:productId', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id FROM wishlist_items WHERE user_id=$1 AND product_id=$2',
      [req.user.id, req.params.productId]
    );
    res.json({ inWishlist: !!rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to check wishlist' });
  }
});

module.exports = router;
