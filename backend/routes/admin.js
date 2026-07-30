const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { sendEmail, emailTemplates } = require('../config/email');
const { revokeAllUserSessions } = require('../services/sessionService');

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
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const targetResult = await client.query(
      'SELECT id, role, is_active FROM users WHERE id=$1 FOR UPDATE',
      [req.params.id]
    );
    const target = targetResult.rows[0];
    if (!target) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }
    if (target.id === req.user.id && target.is_active) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You cannot deactivate your own administrator account' });
    }
    if (target.role === 'admin' && target.is_active) {
      const activeAdmins = await client.query(
        "SELECT COUNT(*)::int AS count FROM users WHERE role='admin' AND is_active=true"
      );
      if (activeAdmins.rows[0].count <= 1) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'The last active administrator cannot be deactivated' });
      }
    }

    const { rows } = await client.query(
      `UPDATE users
       SET is_active=NOT is_active, updated_at=NOW()
       WHERE id=$1
       RETURNING id, email, is_active`,
      [target.id]
    );
    if (!rows[0].is_active) {
      await revokeAllUserSessions(target.id, 'account_deactivated', client);
    }
    await client.query('COMMIT');
    return res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    return res.status(500).json({ error: 'Failed to toggle user' });
  } finally {
    client.release();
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
    const verified = req.body?.verified !== false;
    const updated = await db.query(
      `UPDATE farmer_profiles
       SET is_verified=$2,
           verified_at=CASE WHEN $2 THEN NOW() ELSE NULL END,
           updated_at=NOW()
       WHERE user_id=$1
       RETURNING user_id, farm_name, is_verified, verified_at`,
      [req.params.userId, verified]
    );
    if (!updated.rows[0]) {
      return res.status(404).json({ error: 'Seller profile not found' });
    }
    const farmer = await db.query(
      'SELECT u.email, fp.farm_name FROM users u JOIN farmer_profiles fp ON fp.user_id=u.id WHERE u.id=$1',
      [req.params.userId]
    );
    if (verified && farmer.rows[0]) {
      sendEmail(
        farmer.rows[0].email,
        'Your farm is verified on Bagimdan!',
        emailTemplates.farmerApproved(farmer.rows[0].farm_name)
      ).catch(console.error);
    }
    return res.json({
      message: verified ? 'Seller verified' : 'Seller verification revoked',
      seller: updated.rows[0],
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update seller verification' });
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
    const parsedLimit = Number.parseInt(limit, 10);
    const parsedPage = Number.parseInt(page, 10);
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 20;
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const offset = (safePage - 1) * safeLimit;
    const validStatuses = ['draft', 'pending_review', 'published', 'rejected', 'archived'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid product status' });
    }

    const params = status ? [status] : [];
    const statusFilter = status ? 'WHERE p.status = $1' : '';
    const count = await db.query(`SELECT COUNT(*) FROM products p ${statusFilter}`, params);
    params.push(safeLimit, offset);
    const { rows } = await db.query(
      `SELECT p.*, fp.farm_name, u.email as farmer_email,
              (SELECT pm.decision FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_decision,
              (SELECT pm.reason FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_reason,
              (SELECT pm.confidence FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_confidence
       FROM products p
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN users u ON u.id = p.farmer_id
       ${statusFilter}
       ORDER BY p.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ products: rows, total: parseInt(count.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// PUT /api/admin/products/:id/moderate
router.put('/products/:id/moderate', authenticate, requireAdmin, async (req, res) => {
  const { decision, reason } = req.body;
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be approved or rejected' });
  }
  if (!String(reason || '').trim()) {
    return res.status(400).json({ error: 'A moderation reason is required' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const product = await client.query('SELECT id FROM products WHERE id=$1 FOR UPDATE', [
      req.params.id,
    ]);
    if (!product.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Product not found' });
    }
    const status = decision === 'approved' ? 'published' : 'rejected';
    const { rows } = await client.query(
      'UPDATE products SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *',
      [status, req.params.id]
    );
    await client.query(
      `INSERT INTO product_moderation
         (product_id, decision, reason, model, reviewed_by, raw_result)
       VALUES ($1,$2,$3,'manual-admin',$4,$5)`,
      [
        req.params.id,
        decision,
        String(reason).trim(),
        req.user.id,
        JSON.stringify({ source: 'manual-admin' }),
      ]
    );
    await client.query('COMMIT');
    return res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    return res.status(500).json({ error: 'Failed to moderate product' });
  } finally {
    client.release();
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
