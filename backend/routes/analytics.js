const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

// GET /api/analytics/dashboard (admin)
router.get('/dashboard', authenticate, requireAdmin, async (req, res) => {
  try {
    const [
      overview, orderTrend, topFarmers, topProducts, categoryStats
    ] = await Promise.all([
      db.query(
        `SELECT
           (SELECT COUNT(*) FROM users WHERE role='buyer') as buyers,
           (SELECT COUNT(*) FROM users WHERE role='farmer') as farmers,
           (SELECT COUNT(*) FROM orders WHERE created_at > NOW() - INTERVAL '30 days') as orders_30d,
           (SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status='paid' AND created_at > NOW() - INTERVAL '30 days') as revenue_30d`
      ),
      db.query(
        `SELECT DATE_TRUNC('day', created_at) as day, COUNT(*) as orders, SUM(total) as revenue
         FROM orders WHERE payment_status='paid' AND created_at > NOW() - INTERVAL '30 days'
         GROUP BY day ORDER BY day`
      ),
      db.query(
        `SELECT fp.farm_name, u.email, COUNT(DISTINCT oi.order_id) as orders,
                COALESCE(SUM(oi.total),0) as revenue
         FROM farmer_profiles fp
         JOIN users u ON u.id = fp.user_id
         JOIN products p ON p.farmer_id = fp.user_id
         JOIN order_items oi ON oi.product_id = p.id
         JOIN orders o ON o.id = oi.order_id AND o.payment_status='paid'
         GROUP BY fp.farm_name, u.email
         ORDER BY revenue DESC LIMIT 10`
      ),
      db.query(
        `SELECT p.name, fp.farm_name, SUM(oi.quantity) as units_sold, SUM(oi.total) as revenue
         FROM products p
         JOIN order_items oi ON oi.product_id = p.id
         JOIN orders o ON o.id = oi.order_id AND o.payment_status='paid'
         LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
         GROUP BY p.id, fp.farm_name
         ORDER BY revenue DESC LIMIT 10`
      ),
      db.query(
        `SELECT c.name, COUNT(DISTINCT p.id) as products, SUM(oi.total) as revenue
         FROM categories c
         JOIN products p ON p.category_id = c.id
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.payment_status='paid'
         GROUP BY c.name ORDER BY revenue DESC NULLS LAST`
      ),
    ]);

    res.json({
      overview: overview.rows[0],
      orderTrend: orderTrend.rows,
      topFarmers: topFarmers.rows,
      topProducts: topProducts.rows,
      categoryStats: categoryStats.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
