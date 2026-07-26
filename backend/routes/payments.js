const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const {
  stripe,
  publicConfig,
  keyPairValid,
  webhookSecret,
  webhookSecretValid,
  stripeErrorResponse,
} = require('../config/stripe');

// GET /api/payments/config
// A Stripe publishable key is designed for browser use. Secret keys never leave the server.
router.get('/config', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(publicConfig);
});

// POST /api/payments/create-intent
router.post('/create-intent', authenticate, async (req, res) => {
  if (!stripe || !keyPairValid) {
    return res.status(503).json({ error: 'Card payments are not configured' });
  }
  const { order_id } = req.body;
  if (!order_id) return res.status(400).json({ error: 'order_id required' });

  try {
    const { rows } = await db.query(
      "SELECT id, total, order_number FROM orders WHERE id=$1 AND user_id=$2 AND status='pending'",
      [order_id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Order not found or already paid' });

    const amountCents = Math.round(parseFloat(rows[0].total) * 100);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      return res.status(400).json({ error: 'Order total is invalid' });
    }

    const existing = await db.query(
      `SELECT transaction_id
       FROM payment_transactions
       WHERE order_id=$1 AND payment_method='stripe' AND status='pending'
       ORDER BY created_at DESC
       LIMIT 1`,
      [order_id]
    );

    if (existing.rows[0]) {
      const currentIntent = await stripe.paymentIntents.retrieve(existing.rows[0].transaction_id);
      if (currentIntent.status === 'succeeded' || currentIntent.status === 'processing') {
        if (currentIntent.status === 'succeeded') {
          await db.query(
            `UPDATE orders
             SET status='processing', payment_status='paid', updated_at=NOW()
             WHERE id=$1 AND user_id=$2 AND status='pending'`,
            [order_id, req.user.id]
          );
          await db.query(
            "UPDATE payment_transactions SET status='succeeded', updated_at=NOW() WHERE transaction_id=$1",
            [currentIntent.id]
          );
        }
        return res.json({
          paymentIntentId: currentIntent.id,
          status: currentIntent.status,
        });
      }

      const reusableStatuses = ['requires_payment_method', 'requires_confirmation', 'requires_action'];
      if (
        reusableStatuses.includes(currentIntent.status) &&
        currentIntent.amount === amountCents &&
        currentIntent.currency === 'azn' &&
        currentIntent.metadata?.order_id === String(order_id)
      ) {
        return res.json({
          clientSecret: currentIntent.client_secret,
          paymentIntentId: currentIntent.id,
        });
      }

      await db.query(
        "UPDATE payment_transactions SET status='cancelled', updated_at=NOW() WHERE transaction_id=$1",
        [currentIntent.id]
      );
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: 'azn',
      metadata: { order_id: rows[0].id.toString(), order_number: rows[0].order_number },
      automatic_payment_methods: { enabled: true },
    });

    await db.query(
      `INSERT INTO payment_transactions (order_id, transaction_id, payment_method, amount, status)
       VALUES ($1,$2,'stripe',$3,'pending')`,
      [order_id, paymentIntent.id, rows[0].total]
    );

    res.json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id });
  } catch (err) {
    console.error('Stripe create-intent error:', err?.type || err?.name, err?.message);
    const response = stripeErrorResponse(err, 'Failed to create payment intent');
    res.status(response.status).json({ error: response.message });
  }
});

// POST /api/payments/confirm
router.post('/confirm', authenticate, async (req, res) => {
  if (!stripe || !keyPairValid) {
    return res.status(503).json({ error: 'Card payments are not configured' });
  }
  const { payment_intent_id, order_id } = req.body;
  if (!payment_intent_id || !order_id) {
    return res.status(400).json({ error: 'payment_intent_id and order_id are required' });
  }
  try {
    const order = await db.query(
      `SELECT o.id, o.total
       FROM orders o
       JOIN payment_transactions pt ON pt.order_id = o.id
       WHERE o.id = $1 AND o.user_id = $2 AND pt.transaction_id = $3`,
      [order_id, req.user.id, payment_intent_id]
    );
    if (!order.rows[0]) {
      return res.status(404).json({ error: 'Payment transaction not found' });
    }

    const intent = await stripe.paymentIntents.retrieve(payment_intent_id);
    if (intent.metadata?.order_id !== String(order_id)) {
      return res.status(400).json({ error: 'Payment does not belong to this order' });
    }
    const expectedAmount = Math.round(parseFloat(order.rows[0].total) * 100);
    if (intent.amount !== expectedAmount || intent.currency !== 'azn') {
      return res.status(400).json({ error: 'Payment amount or currency does not match the order' });
    }

    if (intent.status === 'succeeded') {
      await db.query(
        `UPDATE orders
         SET status='processing', payment_status='paid', updated_at=NOW()
         WHERE id=$1 AND user_id=$2 AND status='pending' AND payment_status <> 'refunded'`,
        [order_id, req.user.id]
      );
      await db.query(
        "UPDATE payment_transactions SET status='succeeded' WHERE transaction_id=$1",
        [payment_intent_id]
      );
      res.json({ message: 'Payment confirmed', status: 'succeeded' });
    } else {
      res.status(400).json({ error: 'Payment not completed', status: intent.status });
    }
  } catch (err) {
    console.error('Stripe confirm error:', err?.type || err?.name, err?.message);
    const response = stripeErrorResponse(err, 'Failed to confirm payment');
    res.status(response.status).json({ error: response.message });
  }
});

// POST /api/payments/webhook (raw body, no auth)
router.post('/webhook', async (req, res) => {
  if (!stripe || !webhookSecretValid) {
    return res.status(503).json({ error: 'Stripe webhook is not configured' });
  }
  const sig = req.headers['stripe-signature'];
  if (!sig) return res.status(400).json({ error: 'Stripe signature is required' });
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object;
        const orderId = pi.metadata.order_id;
        if (orderId) {
          await db.query(
            `UPDATE orders
             SET status='processing', payment_status='paid', updated_at=NOW()
             WHERE id=$1
               AND status='pending'
               AND payment_status <> 'refunded'
               AND total=$2`,
            [orderId, pi.amount_received / 100]
          );
          await db.query(
            "UPDATE payment_transactions SET status='succeeded' WHERE transaction_id=$1",
            [pi.id]
          );
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const pi = event.data.object;
        await db.query(
          "UPDATE payment_transactions SET status='failed' WHERE transaction_id=$1",
          [pi.id]
        );
        break;
      }
      case 'charge.refunded': {
        const charge = event.data.object;
        const txn = await db.query(
          'SELECT order_id FROM payment_transactions WHERE transaction_id=$1',
          [charge.payment_intent]
        );
        if (txn.rows[0]) {
          if (charge.refunded) {
            await db.query(
              "UPDATE orders SET status='refunded', payment_status='refunded', updated_at=NOW() WHERE id=$1",
              [txn.rows[0].order_id]
            );
            await db.query(
              "UPDATE payment_transactions SET status='refunded', updated_at=NOW() WHERE transaction_id=$1",
              [charge.payment_intent]
            );
          }
        }
        break;
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook processing error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

module.exports = router;
