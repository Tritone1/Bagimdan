const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireAdmin, requireFarmer } = require('../middleware/auth');
const { sendEmail, emailTemplates } = require('../config/email');
const { v4: uuidv4 } = require('uuid');

// GET /api/orders — buyer's orders
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 10;
    const offset = (safePage - 1) * safeLimit;

    let conditions = ['o.user_id = $1'];
    const params = [req.user.id];
    let idx = 2;
    if (status) { conditions.push(`o.status = $${idx++}`); params.push(status); }

    const where = 'WHERE ' + conditions.join(' AND ');
    const count = await db.query(`SELECT COUNT(*) FROM orders o ${where}`, params);

    params.push(safeLimit, offset);
    const { rows } = await db.query(
      `SELECT o.*, COUNT(oi.id) as item_count
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      params
    );

    res.json({
      orders: rows,
      pagination: { total: parseInt(count.rows[0].count), page: safePage, limit: safeLimit },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id — order detail
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT o.*, u.email, u.first_name || ' ' || u.last_name as customer_name
       FROM orders o JOIN users u ON u.id = o.user_id
       WHERE o.id = $1 AND (
         o.user_id = $2
         OR $3 = 'admin'
         OR (
           $3 = 'farmer'
           AND EXISTS (
             SELECT 1
             FROM order_items authorized_item
             JOIN products authorized_product ON authorized_product.id = authorized_item.product_id
             WHERE authorized_item.order_id = o.id AND authorized_product.farmer_id = $2
           )
         )
       )`,
      [req.params.id, req.user.id, req.user.role]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Order not found' });

    const items = await db.query(
      `SELECT oi.*, fp.farm_name FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       WHERE oi.order_id = $1`,
      [req.params.id]
    );
    rows[0].items = items.rows;

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// POST /api/orders/create
router.post('/create', authenticate, async (req, res) => {
  const {
    shipping_address, billing_address, payment_method = 'cash_on_delivery',
    delivery_type = 'delivery', pickup_location_id, coupon_code, notes
  } = req.body;

  const allowedPaymentMethods = ['stripe', 'cash_on_delivery'];
  if (!allowedPaymentMethods.includes(payment_method)) {
    return res.status(400).json({ error: 'Invalid payment method' });
  }
  if (!['delivery', 'pickup'].includes(delivery_type)) {
    return res.status(400).json({ error: 'Invalid delivery type' });
  }
  if (delivery_type === 'delivery' && (!shipping_address?.address || !shipping_address?.city)) {
    return res.status(400).json({ error: 'A complete shipping address is required' });
  }
  if (delivery_type === 'pickup' && !pickup_location_id) {
    return res.status(400).json({ error: 'A pickup location is required' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Get cart
    const cart = await client.query(
      `SELECT ci.quantity, p.id as product_id, p.name, p.sku,
              COALESCE(p.sale_price, p.price) as unit_price,
              p.stock_quantity, p.farmer_id
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1 AND p.status = 'published'
       FOR UPDATE OF p`,
      [req.user.id]
    );
    if (!cart.rows.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Validate stock
    for (const item of cart.rows) {
      if (item.stock_quantity < item.quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Insufficient stock for ${item.name}` });
      }
    }

    let subtotal = cart.rows.reduce((sum, i) => sum + parseFloat(i.unit_price) * i.quantity, 0);
    let discount = 0;
    let coupon_id = null;

    // Apply coupon
    if (coupon_code) {
      const couponRes = await client.query(
        `SELECT * FROM coupons WHERE code=$1 AND is_active=true AND (expires_at IS NULL OR expires_at > NOW())
         AND (usage_limit IS NULL OR used_count < usage_limit)`,
        [coupon_code.toUpperCase()]
      );
      const coupon = couponRes.rows[0];
      if (coupon) {
        if (!coupon.minimum_order_amount || subtotal >= parseFloat(coupon.minimum_order_amount)) {
          coupon_id = coupon.id;
          discount = coupon.type === 'percentage'
            ? (subtotal * parseFloat(coupon.amount)) / 100
            : parseFloat(coupon.amount);
          discount = Math.min(discount, subtotal);
        }
      }
    }

    if (delivery_type === 'pickup') {
      const pickupLocation = await client.query(
        'SELECT id FROM pickup_locations WHERE id = $1 AND is_active = true',
        [pickup_location_id]
      );
      if (!pickupLocation.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Invalid pickup location' });
      }
    }

    const shipping = delivery_type === 'pickup' || subtotal >= 20 ? 0 : 3.99;
    const total = Math.max(0, subtotal - discount + shipping);
    const orderNumber = 'ORD-' + Date.now().toString(36).toUpperCase();

    const { rows: order } = await client.query(
      `INSERT INTO orders
         (user_id, order_number, status, subtotal, discount, shipping_cost, total,
          payment_method, delivery_type, shipping_address, billing_address, coupon_id, notes)
       VALUES ($1,$2,'pending',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        req.user.id, orderNumber, subtotal.toFixed(2), discount.toFixed(2),
        shipping.toFixed(2), total.toFixed(2), payment_method, delivery_type,
        shipping_address ? JSON.stringify(shipping_address) : null,
        billing_address ? JSON.stringify(billing_address) : null,
        coupon_id, notes || null
      ]
    );

    // Insert order items & decrement stock
    for (const item of cart.rows) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, product_sku, price, quantity, total)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [order[0].id, item.product_id, item.name, item.sku,
         item.unit_price, item.quantity, (parseFloat(item.unit_price) * item.quantity).toFixed(2)]
      );
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
        [item.quantity, item.product_id]
      );
    }

    // Handle pickup
    if (delivery_type === 'pickup' && pickup_location_id) {
      await client.query(
        `INSERT INTO order_pickups (order_id, location_id, status) VALUES ($1,$2,'pending')`,
        [order[0].id, pickup_location_id]
      );
    }

    // Update coupon usage
    if (coupon_id) {
      await client.query('UPDATE coupons SET used_count = used_count + 1 WHERE id=$1', [coupon_id]);
    }

    // Clear cart
    await client.query('DELETE FROM cart_items WHERE user_id=$1', [req.user.id]);

    await client.query('COMMIT');

    // Send confirmation email
    const { rows: user } = await db.query('SELECT email, first_name FROM users WHERE id=$1', [req.user.id]);
    sendEmail(
      user[0].email,
      `Order Confirmed - ${orderNumber}`,
      emailTemplates.orderConfirmed(orderNumber, total.toFixed(2))
    ).catch(console.error);

    res.status(201).json(order[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Failed to create order' });
  } finally {
    client.release();
  }
});

// PUT /api/orders/:id/cancel
router.put('/:id/cancel', authenticate, async (req, res) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      "SELECT * FROM orders WHERE id=$1 AND user_id=$2 AND status IN ('pending','processing') FOR UPDATE",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found or cannot be cancelled' });
    }
    if (rows[0].payment_status === 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Paid orders require a refund request before cancellation' });
    }

    await client.query("UPDATE orders SET status='cancelled', updated_at=NOW() WHERE id=$1", [req.params.id]);

    // Restore stock
    await client.query(
      `UPDATE products p
       SET stock_quantity = p.stock_quantity + item_totals.quantity
       FROM (
         SELECT product_id, SUM(quantity)::int AS quantity
         FROM order_items
         WHERE order_id = $1
         GROUP BY product_id
       ) item_totals
       WHERE p.id = item_totals.product_id`,
      [req.params.id]
    );

    await client.query('COMMIT');
    res.json({ message: 'Order cancelled' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Failed to cancel order' });
  } finally {
    client.release();
  }
});

// PUT /api/orders/:id/status (farmer/admin only)
router.put('/:id/status', authenticate, requireFarmer, async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  if (req.user.role !== 'admin' && ['pending', 'refunded'].includes(status)) {
    return res.status(403).json({ error: 'Only administrators can set this status' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT o.*
       FROM orders o
       WHERE o.id = $1
         AND (
           $2 = 'admin'
           OR EXISTS (
             SELECT 1
             FROM order_items authorized_item
             JOIN products authorized_product ON authorized_product.id = authorized_item.product_id
             WHERE authorized_item.order_id = o.id AND authorized_product.farmer_id = $3
           )
         )
       FOR UPDATE`,
      [req.params.id, req.user.role, req.user.id]
    );
    if (!existing.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }

    const currentStatus = existing.rows[0].status;
    const transitions = {
      pending: ['processing', 'cancelled'],
      processing: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
      refunded: [],
    };
    if (status !== currentStatus && !transitions[currentStatus]?.includes(status) && req.user.role !== 'admin') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Cannot change order from ${currentStatus} to ${status}` });
    }

    const { rows } = await client.query(
      `UPDATE orders
       SET status=$1::varchar,
           payment_status=CASE
             WHEN $1::varchar='delivered' AND payment_method='cash_on_delivery' THEN 'paid'
             ELSE payment_status
           END,
           updated_at=NOW()
       WHERE id=$2
       RETURNING *`,
      [status, req.params.id]
    );

    if (status === 'cancelled' && currentStatus !== 'cancelled') {
      await client.query(
        `UPDATE products p
         SET stock_quantity = p.stock_quantity + item_totals.quantity
         FROM (
           SELECT product_id, SUM(quantity)::int AS quantity
           FROM order_items
           WHERE order_id = $1
           GROUP BY product_id
         ) item_totals
         WHERE p.id = item_totals.product_id`,
        [req.params.id]
      );
    }

    await client.query('COMMIT');

    // Notify buyer
    const buyer = await db.query('SELECT u.email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id=$1', [req.params.id]);
    if (buyer.rows[0]) {
      sendEmail(buyer.rows[0].email, `Order ${rows[0].order_number} Update`, emailTemplates.orderStatusUpdate(rows[0].order_number, status)).catch(console.error);
    }

    res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Order status update failed:', err);
    res.status(500).json({ error: 'Failed to update status' });
  } finally {
    client.release();
  }
});

module.exports = router;
