const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/promotions/active
router.get('/active', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM promotions
       WHERE is_active=true AND (start_date IS NULL OR start_date <= NOW())
       AND (end_date IS NULL OR end_date >= NOW())
       ORDER BY created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch promotions' });
  }
});

// GET /api/promotions (admin)
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM promotions ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch promotions' });
  }
});

// POST /api/promotions (admin)
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { name, description, promotion_type, discount_value, discount_type, start_date, end_date, category_ids } = req.body;
  if (!name || !promotion_type) return res.status(400).json({ error: 'name and promotion_type required' });
  try {
    const { rows } = await db.query(
      `INSERT INTO promotions (name, description, promotion_type, discount_value, discount_type, start_date, end_date, applicable_category_ids)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [name, description, promotion_type, discount_value || 0, discount_type || 'percentage',
       start_date || null, end_date || null, category_ids ? JSON.stringify(category_ids) : null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create promotion' });
  }
});

// DELETE /api/promotions/:id (admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.query('UPDATE promotions SET is_active=false WHERE id=$1', [req.params.id]);
    res.json({ message: 'Promotion deactivated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to deactivate promotion' });
  }
});

module.exports = router;
