const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { sendEmail, emailTemplates } = require('../config/email');

// GET /api/admin/stats
router.get('/stats', authenticate, requireAdmin, async (req, res) => {
  try {
    const [platform, orders, users, products] = await Promise.all([
      db.query(
        `SELECT
           (SELECT COUNT(*) FROM users WHERE role='buyer') as buyers,
           (SELECT COUNT(*) FROM users WHERE role='farmer') as farmers,
           (SELECT COUNT(*) FROM farmer_profiles WHERE is_verified=true) as verified_farmers,
           (SELECT COUNT(*) FROM products WHERE status='published') as active_products,
           (SELECT COUNT(*) FROM orders) as total_orders,
           (SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status='paid') as total_revenue`
      ),
      db.query(
        `SELECT status, COUNT(*) as count FROM orders GROUP BY status`
      ),
      db.query(
        `SELECT DATE_TRUNC('month', created_at) as month, COUNT(*) as count
         FROM users WHERE created_at > NOW() - INTERVAL '12 months'
         GROUP BY month ORDER BY month`
      ),
      db.query(
        `SELECT DATE_TRUNC('month', o.created_at) as month, SUM(o.total) as revenue
         FROM orders o WHERE o.payment_status='paid' AND o.created_at > NOW() - INTERVAL '12 months'
         GROUP BY month ORDER BY month`
      ),
    ]);
    res.json({
      platform: platform.rows[0],
      ordersByStatus: orders.rows,
      userGrowth: users.rows,
      revenueByMonth: products.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/admin/users
router.get('/users', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const safeLimit = Math.min(parseInt(limit), 100);
    const offset = (parseInt(page) - 1) * safeLimit;

    let conditions = [];
    const params = [];
    let idx = 1;

    if (role) { conditions.push(`u.role = $${idx++}`); params.push(role); }
    if (search) {
      conditions.push(`(u.email ILIKE $${idx} OR u.first_name ILIKE $${idx} OR u.last_name ILIKE $${idx})`);
      params.push(`%${search}%`); idx++;
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const count = await db.query(`SELECT COUNT(*) FROM users u ${where}`, params);

    params.push(safeLimit, offset);
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at,
              fp.farm_name, fp.is_verified
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       ${where}
       ORDER BY u.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      params
    );
    res.json({ users: rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// PUT /api/admin/users/:id/toggle
router.put('/users/:id/toggle', authenticate, requireAdmin, async (req, res) => {
  try {
    const { rows } = await db.query(
      'UPDATE users SET is_active = NOT is_active WHERE id=$1 RETURNING id, email, is_active',
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle user' });
  }
});

// GET /api/admin/farmers — pending verification
router.get('/farmers', authenticate, requireAdmin, async (req, res) => {
  try {
    const { verified } = req.query;
    const { rows } = await db.query(
      `SELECT fp.*, u.email, u.first_name, u.last_name, u.created_at as member_since
       FROM farmer_profiles fp
       JOIN users u ON u.id = fp.user_id
       ${verified !== undefined ? `WHERE fp.is_verified = ${verified === 'true'}` : ''}
       ORDER BY fp.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch farmers' });
  }
});

// PUT /api/admin/farmers/:userId/verify
router.put('/farmers/:userId/verify', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.query(
      'UPDATE farmer_profiles SET is_verified=true, verified_at=NOW() WHERE user_id=$1',
      [req.params.userId]
    );
    const farmer = await db.query(
      'SELECT u.email, fp.farm_name FROM users u JOIN farmer_profiles fp ON fp.user_id=u.id WHERE u.id=$1',
      [req.params.userId]
    );
    if (farmer.rows[0]) {
      sendEmail(
        farmer.rows[0].email,
        'Your farm is verified on Bagimdan!',
        emailTemplates.farmerApproved(farmer.rows[0].farm_name)
      ).catch(console.error);
    }
    res.json({ message: 'Farmer verified' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify farmer' });
  }
});

// GET /api/admin/orders
router.get('/orders', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const safeLimit = Math.min(parseInt(limit), 100);
    const offset = (parseInt(page) - 1) * safeLimit;

    let conditions = [];
    const params = [];
    let idx = 1;
    if (status) { conditions.push(`o.status = $${idx++}`); params.push(status); }
    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const count = await db.query(`SELECT COUNT(*) FROM orders o ${where}`, params);
    params.push(safeLimit, offset);

    const { rows } = await db.query(
      `SELECT o.*, u.email, u.first_name || ' ' || u.last_name as customer_name
       FROM orders o JOIN users u ON u.id = o.user_id
       ${where}
       ORDER BY o.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      params
    );
    res.json({ orders: rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/admin/products (pending approval etc.)
router.get('/products', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const safeLimit = Math.min(parseInt(limit), 100);
    const offset = (parseInt(page) - 1) * safeLimit;

    const statusFilter = status ? `WHERE p.status = '${status}'` : '';
    const count = await db.query(`SELECT COUNT(*) FROM products p ${statusFilter}`);
    const { rows } = await db.query(
      `SELECT p.*, fp.farm_name, u.email as farmer_email
       FROM products p
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN users u ON u.id = p.farmer_id
       ${statusFilter}
       ORDER BY p.created_at DESC LIMIT $1 OFFSET $2`,
      [safeLimit, offset]
    );
    res.json({ products: rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/admin/reviews (moderation)
router.get('/reviews', authenticate, requireAdmin, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT r.*, p.name as product_name, u.email as reviewer_email
       FROM product_reviews r
       JOIN products p ON p.id = r.product_id
       JOIN users u ON u.id = r.user_id
       WHERE r.is_approved = false
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// PUT /api/admin/reviews/:id/approve
router.put('/reviews/:id/approve', authenticate, requireAdmin, async (req, res) => {
  try {
    await db.query('UPDATE product_reviews SET is_approved=true WHERE id=$1', [req.params.id]);
    res.json({ message: 'Review approved' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to approve review' });
  }
});

module.exports = router;
