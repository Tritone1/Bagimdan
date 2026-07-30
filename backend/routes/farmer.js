const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireFarmer } = require('../middleware/auth');

// GET /api/farmer/dashboard
router.get('/dashboard', authenticate, requireFarmer, async (req, res) => {
  try {
    const farmerId = req.user.id;

    const [profile, stats, recentOrders, topProducts] = await Promise.all([
      db.query(
        'SELECT * FROM farmer_profiles WHERE user_id=$1',
        [farmerId]
      ),
      db.query(
        `SELECT
           COUNT(DISTINCT o.id) as total_orders,
           COALESCE(SUM(oi.total), 0) as total_revenue,
           COUNT(DISTINCT p.id) as total_products,
           COUNT(DISTINCT o.user_id) as total_customers
         FROM products p
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.payment_status = 'paid'
         WHERE p.farmer_id = $1`,
        [farmerId]
      ),
      db.query(
        `SELECT o.order_number, o.status, o.total, o.created_at,
                u.first_name || ' ' || u.last_name as customer_name
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         JOIN products p ON p.id = oi.product_id AND p.farmer_id = $1
         JOIN users u ON u.id = o.user_id
         GROUP BY o.id, u.first_name, u.last_name
         ORDER BY o.created_at DESC LIMIT 5`,
        [farmerId]
      ),
      db.query(
        `SELECT p.id, p.name, p.image_url,
                COALESCE(SUM(oi.quantity), 0) as units_sold,
                COALESCE(SUM(oi.total), 0) as revenue
         FROM products p
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.payment_status = 'paid'
         WHERE p.farmer_id = $1
         GROUP BY p.id ORDER BY revenue DESC LIMIT 5`,
        [farmerId]
      ),
    ]);

    res.json({
      profile: profile.rows[0],
      stats: stats.rows[0],
      recentOrders: recentOrders.rows,
      topProducts: topProducts.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

// GET /api/farmer/profile
router.get('/profile', authenticate, requireFarmer, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT fp.*, u.email, u.first_name, u.last_name, u.phone
       FROM farmer_profiles fp JOIN users u ON u.id = fp.user_id
       WHERE fp.user_id = $1`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// PUT /api/farmer/profile
router.put('/profile', authenticate, requireFarmer, async (req, res) => {
  const {
    farm_name, farm_location, farm_description, farm_bio,
    certifications, opening_hours, social_media, phone
  } = req.body;

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE farmer_profiles SET
         farm_name=COALESCE($1,farm_name),
         farm_location=COALESCE($2,farm_location),
         farm_description=COALESCE($3,farm_description),
         farm_bio=COALESCE($4,farm_bio),
         certifications=COALESCE($5,certifications),
         opening_hours=COALESCE($6,opening_hours),
         social_media=COALESCE($7,social_media),
         updated_at=NOW()
       WHERE user_id=$8 RETURNING *`,
      [farm_name, farm_location, farm_description, farm_bio,
       certifications ? JSON.stringify(certifications) : null,
       opening_hours ? JSON.stringify(opening_hours) : null,
       social_media ? JSON.stringify(social_media) : null,
       req.user.id]
    );
    if (phone !== undefined) {
      await client.query(
        'UPDATE users SET phone=$1, updated_at=NOW() WHERE id=$2',
        [phone || null, req.user.id]
      );
    }
    await client.query('COMMIT');
    res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Failed to update profile' });
  } finally {
    client.release();
  }
});

// GET /api/farmer/products
router.get('/products', authenticate, requireFarmer, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 20;
    const offset = (safePage - 1) * safeLimit;

    let conditions = ['p.farmer_id = $1'];
    const params = [req.user.id];
    let idx = 2;
    if (status) { conditions.push(`p.status = $${idx++}`); params.push(status); }

    const where = 'WHERE ' + conditions.join(' AND ');
    const count = await db.query(`SELECT COUNT(*) FROM products p ${where}`, params);

    params.push(safeLimit, offset);
    const { rows } = await db.query(
      `SELECT p.*, c.name as category_name, c.name_az as category_name_az,
              c.name_ru as category_name_ru, c.slug as category_slug,
              COALESCE(AVG(r.rating),0) as avg_rating, COUNT(DISTINCT r.id) as review_count,
              COALESCE(SUM(oi.quantity),0) as units_sold,
              (SELECT pm.decision FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_decision,
              (SELECT pm.reason FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_reason,
              (SELECT pm.confidence FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_confidence
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved=true
       LEFT JOIN order_items oi ON oi.product_id = p.id
       ${where}
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug
       ORDER BY p.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      params
    );

    res.json({
      products: rows,
      pagination: { total: parseInt(count.rows[0].count), page: safePage, limit: safeLimit },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/farmer/products/:id - includes draft/archived products for their owner
router.get('/products/:id', authenticate, requireFarmer, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, c.name AS category_name, c.name_az AS category_name_az,
              c.name_ru AS category_name_ru, c.slug AS category_slug,
              (SELECT pm.decision FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_decision,
              (SELECT pm.reason FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_reason,
              (SELECT pm.confidence FROM product_moderation pm
               WHERE pm.product_id=p.id ORDER BY pm.created_at DESC LIMIT 1) AS moderation_confidence
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1 AND (p.farmer_id = $2 OR $3 = 'admin')`,
      [req.params.id, req.user.id, req.user.role]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Product not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// GET /api/farmer/orders
router.get('/orders', authenticate, requireFarmer, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 20;
    const offset = (safePage - 1) * safeLimit;

    let params = [req.user.id];
    let havingStatus = '';
    if (status) {
      params.push(status);
      havingStatus = `HAVING o.status = $${params.length}`;
    }

    params.push(safeLimit, offset);

    const { rows } = await db.query(
      `SELECT o.id, o.order_number, o.status, o.total, o.created_at, o.delivery_type,
              u.first_name || ' ' || u.last_name as customer_name, u.email as customer_email,
              JSON_AGG(JSON_BUILD_OBJECT('name', oi.product_name, 'qty', oi.quantity, 'price', oi.price)) as items
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       JOIN products p ON p.id = oi.product_id AND p.farmer_id = $1
       JOIN users u ON u.id = o.user_id
       GROUP BY o.id, u.first_name, u.last_name, u.email
       ${havingStatus}
       ORDER BY o.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/farmer/analytics
router.get('/analytics', authenticate, requireFarmer, async (req, res) => {
  try {
    const farmerId = req.user.id;

    const [monthly, categoryBreakdown, lowStock] = await Promise.all([
      db.query(
        `SELECT DATE_TRUNC('month', o.created_at) as month,
                SUM(oi.total) as revenue, COUNT(DISTINCT o.id) as orders
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         JOIN products p ON p.id = oi.product_id AND p.farmer_id = $1
         WHERE o.payment_status = 'paid' AND o.created_at > NOW() - INTERVAL '12 months'
         GROUP BY month ORDER BY month`,
        [farmerId]
      ),
      db.query(
        `SELECT c.name, COUNT(DISTINCT p.id) as products, COALESCE(SUM(oi.total),0) as revenue
         FROM categories c
         JOIN products p ON p.category_id = c.id AND p.farmer_id = $1
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN orders o ON o.id = oi.order_id AND o.payment_status = 'paid'
         GROUP BY c.name ORDER BY revenue DESC`,
        [farmerId]
      ),
      db.query(
        `SELECT id, name, stock_quantity, unit FROM products
         WHERE farmer_id=$1 AND stock_quantity < 10 AND status='published'
         ORDER BY stock_quantity ASC LIMIT 10`,
        [farmerId]
      ),
    ]);

    res.json({
      monthly: monthly.rows,
      categoryBreakdown: categoryBreakdown.rows,
      lowStock: lowStock.rows,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
