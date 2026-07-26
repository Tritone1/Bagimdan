const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../config/database');
const { authMiddleware, requireFarmer } = require('../middleware/auth');

const router = express.Router();

// Get inventory for a product
router.get('/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const result = await query(
      `SELECT id AS product_id, stock_quantity AS quantity
       FROM products
       WHERE id = $1`,
      [productId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found in inventory' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Inventory fetch error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Upsert inventory (set quantity)
router.post('/', authMiddleware, requireFarmer, [
  body('product_id').notEmpty().withMessage('product_id is required'),
  body('quantity').isInt({ min: 0 }).withMessage('quantity must be a non-negative integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    const { product_id, quantity } = req.body;
    const updated = await query(
      `UPDATE products
       SET stock_quantity = $1, updated_at = NOW()
       WHERE id = $2 AND (farmer_id = $3 OR $4 = 'admin')
       RETURNING id`,
      [quantity, product_id, req.user.id, req.user.role]
    );
    if (!updated.rows.length) {
      return res.status(404).json({ success: false, message: 'Product not found or access denied' });
    }

    res.status(201).json({ success: true, data: { product_id, quantity } });
  } catch (error) {
    console.error('Inventory upsert error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Deduct inventory atomically
router.post('/deduct', authMiddleware, requireFarmer, [
  body('product_id').notEmpty().withMessage('product_id is required'),
  body('quantity').isInt({ min: 1 }).withMessage('quantity must be a positive integer')
], async (req, res) => {
  const client = await require('../config/database').getClient();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation errors', errors: errors.array() });
    }

    const { product_id, quantity } = req.body;

    await client.query('BEGIN');

    const row = await client.query(
      `SELECT p.stock_quantity AS quantity
       FROM products p
       WHERE p.id = $1 AND (p.farmer_id = $2 OR $3 = 'admin')
       FOR UPDATE`,
      [product_id, req.user.id, req.user.role]
    );
    if (row.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const current = row.rows[0].quantity;
    if (current < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: `Insufficient stock. Available: ${current}` });
    }

    const newQty = current - quantity;
    await client.query(
      'UPDATE products SET stock_quantity = $1, updated_at = NOW() WHERE id = $2',
      [newQty, product_id]
    );
    await client.query('COMMIT');

    res.json({ success: true, data: { product_id, quantity: newQty } });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Inventory deduct error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    client.release();
  }
});

module.exports = router;
