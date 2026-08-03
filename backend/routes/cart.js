const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// GET /api/cart
router.get('/', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT ci.id, ci.quantity, ci.created_at,
              p.id as product_id, p.name, p.price, p.sale_price, p.image_url,
              p.stock_quantity, p.unit, p.status,
              fp.farm_name, p.farmer_id
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       WHERE ci.user_id = $1
       ORDER BY ci.created_at DESC`,
      [req.user.id]
    );

    const subtotal = rows.reduce((sum, item) => {
      const price = parseFloat(item.sale_price || item.price);
      return sum + price * item.quantity;
    }, 0);

    res.json({ items: rows, subtotal: subtotal.toFixed(2) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// POST /api/cart/add
router.post('/add', authenticate, async (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  if (!product_id) return res.status(400).json({ error: 'product_id required' });
  const parsedQuantity = Number(quantity);
  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 999) {
    return res.status(400).json({ error: 'Quantity must be a whole number between 1 and 999' });
  }

  try {
    const { rows: product } = await db.query(
      "SELECT id, stock_quantity, status, listing_type FROM products WHERE id=$1",
      [product_id]
    );
    if (!product[0]) return res.status(404).json({ error: 'Product not found' });
    if (product[0].listing_type !== 'SELL') {
      return res.status(400).json({ error: 'Buy requests cannot be added to the cart' });
    }
    if (product[0].status !== 'published') return res.status(400).json({ error: 'Product is not available' });
    if (product[0].stock_quantity < parsedQuantity) {
      return res.status(400).json({ error: 'Insufficient stock' });
    }

    const { rows: existing } = await db.query(
      'SELECT id, quantity FROM cart_items WHERE user_id=$1 AND product_id=$2',
      [req.user.id, product_id]
    );

    if (existing[0]) {
      const newQty = existing[0].quantity + parsedQuantity;
      if (product[0].stock_quantity < newQty) {
        return res.status(400).json({ error: 'Insufficient stock' });
      }
      await db.query('UPDATE cart_items SET quantity=$1, updated_at=NOW() WHERE id=$2', [newQty, existing[0].id]);
    } else {
      await db.query(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES ($1,$2,$3)',
        [req.user.id, product_id, parsedQuantity]
      );
    }

    res.json({ message: 'Added to cart' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
});

// PUT /api/cart/update/:id
router.put('/update/:id', authenticate, async (req, res) => {
  const { quantity } = req.body;
  const parsedQuantity = Number(quantity);
  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 999) {
    return res.status(400).json({ error: 'Quantity must be a whole number between 1 and 999' });
  }

  try {
    const { rows } = await db.query(
      'SELECT ci.id, p.stock_quantity FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.id=$1 AND ci.user_id=$2',
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Cart item not found' });
    if (rows[0].stock_quantity < parsedQuantity) return res.status(400).json({ error: 'Insufficient stock' });

    await db.query('UPDATE cart_items SET quantity=$1, updated_at=NOW() WHERE id=$2', [parsedQuantity, req.params.id]);
    res.json({ message: 'Cart updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// DELETE /api/cart/remove/:id
router.delete('/remove/:id', authenticate, async (req, res) => {
  try {
    await db.query('DELETE FROM cart_items WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    res.json({ message: 'Item removed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// DELETE /api/cart/clear
router.delete('/clear', authenticate, async (req, res) => {
  try {
    await db.query('DELETE FROM cart_items WHERE user_id=$1', [req.user.id]);
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

module.exports = router;
