const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/pickup/locations
router.get('/locations', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM pickup_locations WHERE is_active=true ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pickup locations' });
  }
});

// GET /api/pickup/order/:orderId
router.get('/order/:orderId', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT op.*, pl.name as location_name, pl.address, pl.phone as location_phone
       FROM order_pickups op
       JOIN pickup_locations pl ON pl.id = op.location_id
       JOIN orders o ON o.id = op.order_id AND o.user_id=$2
       WHERE op.order_id=$1`,
      [req.params.orderId, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Pickup not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pickup' });
  }
});

// Admin: create location
router.post('/locations', authenticate, requireAdmin, async (req, res) => {
  const { name, address, phone, opening_hours } = req.body;
  if (!name || !address) return res.status(400).json({ error: 'name and address required' });
  try {
    const { rows } = await db.query(
      `INSERT INTO pickup_locations (name, address, phone, opening_hours)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [name, address, phone || null, opening_hours ? JSON.stringify(opening_hours) : null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create location' });
  }
});

// Admin: update pickup status
router.put('/status/:pickupId', authenticate, requireAdmin, async (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'ready', 'picked_up', 'cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    const { rows } = await db.query(
      'UPDATE order_pickups SET status=$1 WHERE id=$2 RETURNING *',
      [status, req.params.pickupId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Pickup not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update pickup status' });
  }
});

module.exports = router;
