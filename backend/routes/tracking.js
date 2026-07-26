const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// GET /api/tracking/:orderNumber
router.get('/:orderNumber', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT o.id, o.order_number, o.status, o.payment_status, o.delivery_type,
              o.shipping_address, o.created_at, o.updated_at,
              op.status as pickup_status, op.pickup_date,
              pl.name as pickup_location_name, pl.address as pickup_location_address
       FROM orders o
       LEFT JOIN order_pickups op ON op.order_id = o.id
       LEFT JOIN pickup_locations pl ON pl.id = op.location_id
       WHERE o.order_number=$1 AND o.user_id=$2`,
      [req.params.orderNumber, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Order not found' });

    const items = await db.query(
      'SELECT product_name, quantity, price FROM order_items WHERE order_id=$1',
      [rows[0].id]
    );
    rows[0].items = items.rows;

    // Build tracking timeline
    const timeline = buildTimeline(rows[0].status, rows[0].created_at);
    rows[0].timeline = timeline;

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tracking info' });
  }
});

function buildTimeline(status, createdAt) {
  const statuses = ['pending', 'processing', 'shipped', 'delivered'];
  const labels = { pending: 'Order Placed', processing: 'Being Prepared', shipped: 'Out for Delivery', delivered: 'Delivered' };
  const currentIdx = statuses.indexOf(status);

  return statuses.map((s, i) => ({
    status: s,
    label: labels[s],
    completed: i <= currentIdx,
    current: i === currentIdx,
  }));
}

module.exports = router;
