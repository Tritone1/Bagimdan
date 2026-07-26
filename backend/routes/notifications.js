const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { sendEmail } = require('../config/email');

// GET /api/notifications
router.get('/', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', authenticate, async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark notifications' });
  }
});

// POST /api/notifications/back-in-stock/subscribe
router.post('/back-in-stock/subscribe', authenticate, async (req, res) => {
  const product_id = req.body.product_id || req.body.productId;
  if (!product_id) return res.status(400).json({ error: 'product_id required' });
  try {
    const product = await db.query(
      "SELECT id FROM products WHERE id=$1 AND status='published'",
      [product_id]
    );
    if (!product.rows[0]) {
      return res.status(404).json({ error: 'Product not found or unavailable' });
    }
    await db.query(
      `INSERT INTO back_in_stock_subscriptions (user_id, product_id, email)
       SELECT $1, $2, email FROM users WHERE id=$1
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [req.user.id, product_id]
    );
    res.json({ success: true, message: 'Subscribed to back-in-stock notification' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

// GET /api/notifications/back-in-stock/subscriptions
router.get('/back-in-stock/subscriptions', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT bis.id, bis.product_id, bis.email, bis.is_active,
              bis.notification_sent, bis.created_at,
              p.name, p.image_url AS image, p.stock_quantity, p.price, p.sale_price
       FROM back_in_stock_subscriptions bis
       JOIN products p ON p.id = bis.product_id
       WHERE bis.user_id = $1 AND bis.is_active = TRUE
       ORDER BY bis.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to fetch subscriptions' });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', authenticate, async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read=true WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark notification' });
  }
});

// GET /api/notifications/back-in-stock/check/:productId
router.get('/back-in-stock/check/:productId', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT EXISTS(
         SELECT 1 FROM back_in_stock_subscriptions
         WHERE user_id = $1 AND product_id = $2 AND is_active = TRUE
       ) AS subscribed`,
      [req.user.id, req.params.productId]
    );
    res.json({ success: true, data: { subscribed: rows[0].subscribed } });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to check subscription' });
  }
});

// Compatibility endpoint used by the imported client.
router.post('/back-in-stock/unsubscribe', authenticate, async (req, res) => {
  const productId = req.body.productId || req.body.product_id;
  try {
    await db.query(
      'DELETE FROM back_in_stock_subscriptions WHERE user_id=$1 AND product_id=$2',
      [req.user.id, productId]
    );
    res.json({ success: true, message: 'Unsubscribed' });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to unsubscribe' });
  }
});

// DELETE /api/notifications/back-in-stock/unsubscribe/:productId
router.delete('/back-in-stock/unsubscribe/:productId', authenticate, async (req, res) => {
  try {
    await db.query(
      'DELETE FROM back_in_stock_subscriptions WHERE user_id=$1 AND product_id=$2',
      [req.user.id, req.params.productId]
    );
    res.json({ message: 'Unsubscribed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

module.exports = router;
