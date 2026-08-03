const express = require('express');
const router = express.Router();
const {
  createPreOrder,
  createBackOrder,
  getUserPreOrders,
  getUserBackOrders,
  cancelPreOrder,
  notifyAboutAvailability,
  fulfillPreOrder,
  fulfillBackOrder,
  getPreOrderStats
} = require('../services/preOrderService');
const { authMiddleware: verify, adminMiddleware: isAdmin } = require('../middleware/auth');

/**
 * POST /api/pre-orders
 * Create a new pre-order for an upcoming product
 */
router.post('/', verify, async (req, res) => {
  try {
    const { productId, quantity, expectedDate, preOrderPrice } = req.body;
    const parsedQuantity = Number(quantity);
    const parsedPrice = preOrderPrice === undefined || preOrderPrice === null || preOrderPrice === ''
      ? null
      : Number(preOrderPrice);

    if (!productId || !Number.isInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 999) {
      return res.status(400).json({
        success: false,
        message: 'productId and a whole-number quantity between 1 and 999 are required'
      });
    }
    if (expectedDate && Number.isNaN(Date.parse(expectedDate))) {
      return res.status(400).json({ success: false, message: 'expectedDate must be a valid date' });
    }
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      return res.status(400).json({ success: false, message: 'preOrderPrice must be a non-negative number' });
    }

    const product = await require('../config/database').query(
      "SELECT id FROM products WHERE id=$1 AND status='published' AND listing_type='SELL'",
      [productId]
    );
    if (!product.rows[0]) {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable' });
    }

    const result = await createPreOrder(
      req.user.userId,
      productId,
      parsedQuantity,
      expectedDate,
      req.user.email,
      parsedPrice
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error creating pre-order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create pre-order',
      error: error.message
    });
  }
});

/**
 * GET /api/pre-orders
 * Get all pre-orders for the authenticated user
 */
router.get('/', verify, async (req, res) => {
  try {
    const preOrders = await getUserPreOrders(req.user.userId);
    
    res.json({
      success: true,
      data: preOrders,
      message: 'Pre-orders retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching pre-orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pre-orders',
      error: error.message
    });
  }
});

/**
 * DELETE /api/pre-orders/:id
 * Cancel a pre-order
 */
router.delete('/:id', verify, async (req, res) => {
  try {
    // Verify user owns this pre-order
    const preOrderResult = await require('../config/database').query(
      `SELECT user_id FROM pre_orders WHERE id = $1`,
      [req.params.id]
    );

    if (preOrderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pre-order not found'
      });
    }

    if (preOrderResult.rows[0].user_id !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this pre-order'
      });
    }

    const result = await cancelPreOrder(req.params.id, req.body.reason);
    res.json(result);
  } catch (error) {
    console.error('Error cancelling pre-order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel pre-order',
      error: error.message
    });
  }
});

/**
 * GET /api/back-orders
 * Get all back-orders for the authenticated user's orders
 */
router.get('/user/back-orders', verify, async (req, res) => {
  try {
    const backOrders = await getUserBackOrders(req.user.userId);
    
    res.json({
      success: true,
      data: backOrders,
      message: 'Back-orders retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching back-orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch back-orders',
      error: error.message
    });
  }
});

/**
 * POST /api/pre-orders/:productId/notify
 * Notify customers that product is available (admin only)
 */
router.post('/:productId/notify', verify, isAdmin, async (req, res) => {
  try {
    const result = await notifyAboutAvailability(req.params.productId);
    
    res.json({
      success: true,
      data: result,
      message: 'Notifications sent successfully'
    });
  } catch (error) {
    console.error('Error sending notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send notifications',
      error: error.message
    });
  }
});

/**
 * PATCH /api/pre-orders/:id/fulfill
 * Mark pre-order as fulfilled (admin only)
 */
router.patch('/:id/fulfill', verify, isAdmin, async (req, res) => {
  try {
    const result = await fulfillPreOrder(req.params.id);
    
    if (!result.success) {
      return res.status(404).json(result);
    }

    res.json(result);
  } catch (error) {
    console.error('Error fulfilling pre-order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fulfill pre-order',
      error: error.message
    });
  }
});

/**
 * PATCH /api/back-orders/:id/fulfill
 * Mark back-order as fulfilled (admin only)
 */
router.patch('/back-orders/:id/fulfill', verify, isAdmin, async (req, res) => {
  try {
    const { fulfillmentOrderId } = req.body;
    
    const result = await fulfillBackOrder(req.params.id, fulfillmentOrderId);
    
    if (!result.success) {
      return res.status(404).json(result);
    }

    res.json(result);
  } catch (error) {
    console.error('Error fulfilling back-order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fulfill back-order',
      error: error.message
    });
  }
});

/**
 * GET /api/pre-orders/admin/stats
 * Get pre-order and back-order statistics (admin only)
 */
router.get('/admin/stats', verify, isAdmin, async (req, res) => {
  try {
    const stats = await getPreOrderStats();
    
    res.json({
      success: true,
      data: stats,
      message: 'Statistics retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
});

module.exports = router;
