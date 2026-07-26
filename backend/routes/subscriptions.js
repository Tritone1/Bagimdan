const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireFarmer, requireAdmin } = require('../middleware/auth');

// GET /api/subscriptions/plans
router.get('/plans', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM subscription_plans WHERE is_active=true ORDER BY price ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
});

// GET /api/subscriptions/my
router.get('/my', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT s.*, sp.name as plan_name, sp.description as plan_description,
              sp.billing_cycle, sp.price, sp.features
       FROM subscriptions s
       JOIN subscription_plans sp ON sp.id = s.plan_id
       WHERE s.user_id = $1
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
});

// POST /api/subscriptions/create
router.post('/create', authenticate, async (req, res) => {
  const { plan_id, delivery_address } = req.body;
  if (!plan_id) return res.status(400).json({ error: 'plan_id required' });

  try {
    const plan = await db.query('SELECT * FROM subscription_plans WHERE id=$1 AND is_active=true', [plan_id]);
    if (!plan.rows[0]) return res.status(404).json({ error: 'Plan not found' });

    const nextBilling = new Date();
    if (plan.rows[0].billing_cycle === 'weekly') nextBilling.setDate(nextBilling.getDate() + 7);
    else if (plan.rows[0].billing_cycle === 'biweekly') nextBilling.setDate(nextBilling.getDate() + 14);
    else if (plan.rows[0].billing_cycle === 'monthly') nextBilling.setMonth(nextBilling.getMonth() + 1);

    const { rows } = await db.query(
      `INSERT INTO subscriptions (user_id, plan_id, status, next_billing_date, delivery_address)
       VALUES ($1,$2,'active',$3,$4) RETURNING *`,
      [req.user.id, plan_id, nextBilling, delivery_address ? JSON.stringify(delivery_address) : null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create subscription' });
  }
});

// PUT /api/subscriptions/:id/pause
router.put('/:id/pause', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      "UPDATE subscriptions SET status='paused' WHERE id=$1 AND user_id=$2 RETURNING *",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Subscription not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to pause subscription' });
  }
});

// PUT /api/subscriptions/:id/resume
router.put('/:id/resume', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      "UPDATE subscriptions SET status='active' WHERE id=$1 AND user_id=$2 RETURNING *",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Subscription not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to resume subscription' });
  }
});

// PUT /api/subscriptions/:id/cancel
router.put('/:id/cancel', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      "UPDATE subscriptions SET status='cancelled', cancelled_at=NOW() WHERE id=$1 AND user_id=$2 RETURNING *",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Subscription not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

// Admin: create plan
router.post('/plans', authenticate, requireAdmin, async (req, res) => {
  const { name, description, price, billing_cycle, features, image_url } = req.body;
  if (!name || !price || !billing_cycle) return res.status(400).json({ error: 'name, price, billing_cycle required' });
  try {
    const { rows } = await db.query(
      `INSERT INTO subscription_plans (name, description, price, billing_cycle, features, image_url)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name, description, price, billing_cycle, features ? JSON.stringify(features) : null, image_url || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create plan' });
  }
});

module.exports = router;
