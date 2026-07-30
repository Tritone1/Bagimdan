require('dotenv').config();
require('./config/environment').validateEnvironment();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./config/database');
const { uploadDir } = require('./config/uploads');
const { serveUploadedImage } = require('./services/imageStorage');

const app = express();
app.set('trust proxy', 1);
const commerceEnabled = process.env.COMMERCE_ENABLED === 'true';
const allowedOrigins = new Set([
  process.env.FRONTEND_URL || 'http://localhost:3000',
  ...String(process.env.CORS_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean),
  ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:8081'] : []),
]);

// ─── Security Middleware ───────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Native mobile requests do not send a browser Origin header.
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true,
  })
);

// ─── Rate Limiting ─────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// ─── Body Parsing ──────────────────────────────────────────────
// Stripe webhooks need raw body
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Static Files ──────────────────────────────────────────────
app.get('/uploads/:filename', serveUploadedImage);
app.use(
  '/uploads',
  express.static(uploadDir, {
    fallthrough: false,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

// ─── Health Check ──────────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    return res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
      service: 'bagimdan-api',
      marketplaceMode: commerceEnabled ? 'commerce' : 'listings',
    });
  } catch {
    return res.status(503).json({
      status: 'unavailable',
      database: 'disconnected',
      service: 'bagimdan-api',
    });
  }
});

// ─── Routes ────────────────────────────────────────────────────
if (!commerceEnabled) {
  const commerceUnavailable = (req, res) => {
    res.status(410).json({
      error: 'Online shopping is not available yet. Contact the seller directly from the listing.',
      code: 'LISTINGS_ONLY',
    });
  };

  app.use([
    '/api/cart',
    '/api/orders',
    '/api/payments',
    '/api/coupons',
    '/api/tracking',
    '/api/subscriptions',
    '/api/pickup',
    '/api/comparison',
    '/api/gift-cards',
    '/api/pre-orders',
    '/api/customer-groups',
    '/api/returns',
    '/api/farmer/orders',
    '/api/farmer/analytics',
  ], commerceUnavailable);
}

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/search', require('./routes/search'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/promotions', require('./routes/promotions'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/tracking', require('./routes/tracking'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/pickup', require('./routes/localPickup'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/ai-chat', require('./routes/aiChat'));
app.use('/api/farmer', require('./routes/farmer'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/stores', require('./routes/stores'));
app.use('/api/preferences', require('./routes/preferences'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/comparison', require('./routes/comparison'));
app.use('/api/gift-cards', require('./routes/giftCards'));
app.use('/api/pre-orders', require('./routes/preOrders'));
app.use('/api/customer-groups', require('./routes/customerGroups'));
app.use('/api/merchandising', require('./routes/merchandising'));
app.use('/api/returns', require('./routes/returns'));
app.use('/api/admin/review-moderation', require('./routes/reviewModeration'));

// ─── 404 Handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Global Error Handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || 500;
  res.status(status).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// ─── Start Server ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '::', () => {
  console.log(`🌾 Bagimdan API running on port ${PORT}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received; shutting down gracefully`);
  server.close(async () => {
    await db.pool.end().catch(() => undefined);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 25000).unref();
};

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

module.exports = app;
