const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/coupons/validate?code=SAVE10
router.get('/validate', authenticate, async (req, res) => {
  const { code, order_total } = req.query;
  if (!code) return res.status(400).json({ error: 'code required' });

  try {
    const { rows } = await db.query(
      `SELECT * FROM coupons WHERE code=$1 AND is_active=true
       AND (expires_at IS NULL OR expires_at > NOW())
       AND (usage_limit IS NULL OR used_count < usage_limit)`,
      [code.toUpperCase()]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Invalid or expired coupon' });

    const coupon = rows[0];
    let valid = true;
    let message = '';

    if (coupon.minimum_order_amount && order_total && parseFloat(order_total) < parseFloat(coupon.minimum_order_amount)) {
      valid = false;
      message = `Minimum order amount is ₼${coupon.minimum_order_amount}`;
    }

    let discount = 0;
    if (valid && order_total) {
      discount = coupon.type === 'percentage'
        ? (parseFloat(order_total) * parseFloat(coupon.amount)) / 100
        : parseFloat(coupon.amount);
      discount = Math.min(discount, parseFloat(order_total));
    }

    res.json({ valid, coupon: { ...coupon, discount: discount.toFixed(2) }, message });
  } catch (err) {
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

// Admin: GET /api/coupons
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM coupons ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch coupons' });
  }
});

// Admin: POST /api/coupons
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { code, type, amount, minimum_order_amount, usage_limit, expires_at } = req.body;
  if (!code || !type || !amount) return res.status(400).json({ error: 'code, type, amount required' });
  try {
    const { rows } = await db.query(
      `INSERT INTO coupons (code, type, amount, minimum_order_amount, usage_limit, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [code.toUpperCase(), type, amount, minimum_order_amount || null, usage_limit || null, expires_at || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Coupon code already exists' });
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

// Admin: DELETE /api/coupons/:id
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.query('UPDATE coupons SET is_active=false WHERE id=$1', [req.params.id]);
    res.json({ message: 'Coupon deactivated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to deactivate coupon' });
  }
});

module.exports = router;
