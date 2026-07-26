const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { sendEmail, emailTemplates } = require('../config/email');
const { authenticate } = require('../middleware/auth');

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
  const refreshToken = jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { accessToken, refreshToken };
};

// POST /api/auth/register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('first_name').trim().notEmpty(),
    body('last_name').trim().notEmpty(),
    body('role').isIn(['buyer', 'farmer']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password, first_name, last_name, role, phone } = req.body;
    const client = await db.getClient();

    try {
      await client.query('BEGIN');

      const existing = await client.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Email already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const { rows } = await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, phone)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, email, first_name, last_name, role`,
        [email, passwordHash, first_name, last_name, role, phone || null]
      );
      const user = rows[0];

      if (role === 'farmer') {
        const { farm_name, farm_location, farm_description } = req.body;
        await client.query(
          `INSERT INTO farmer_profiles (user_id, farm_name, farm_location, farm_description)
           VALUES ($1,$2,$3,$4)`,
          [user.id, farm_name || `${first_name}'s Farm`, farm_location || '', farm_description || '']
        );
      }

      await client.query('COMMIT');

      const { accessToken, refreshToken } = generateTokens(user.id);

      // Send welcome email (fire and forget)
      sendEmail(email, 'Welcome to Bagimdan! 🌾', emailTemplates.welcome(first_name)).catch(console.error);

      res.status(201).json({ user, accessToken, refreshToken });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(err);
      res.status(500).json({ error: 'Registration failed' });
    } finally {
      client.release();
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const { rows } = await db.query(
        `SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name, u.role, u.is_active,
                fp.farm_name, fp.is_verified as farm_verified
         FROM users u
         LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
         WHERE u.email = $1`,
        [email]
      );

      const user = rows[0];
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });
      if (!user.is_active) return res.status(403).json({ error: 'Account is deactivated' });

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      const { accessToken, refreshToken } = generateTokens(user.id);
      delete user.password_hash;

      res.json({ user, accessToken, refreshToken });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.phone, u.created_at,
              fp.farm_name, fp.farm_location, fp.farm_description, fp.is_verified as farm_verified,
              fp.profile_image as farm_image
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

  try {
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );
    const { rows } = await db.query(
      'SELECT id FROM users WHERE id = $1 AND is_active = true',
      [decoded.userId]
    );
    if (!rows[0]) return res.status(401).json({ error: 'Invalid refresh token' });

    const { accessToken, refreshToken: newRefresh } = generateTokens(decoded.userId);
    res.json({ accessToken, refreshToken: newRefresh });
  } catch {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  [
    body('email').isEmail().normalizeEmail(),
    body('locale').optional().isIn(['en', 'az']),
  ],
  async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, locale = 'en' } = req.body;
    const { rows } = await db.query('SELECT id, first_name FROM users WHERE email = $1', [email]);

    // Always return success to prevent email enumeration
    if (!rows[0]) return res.json({ message: 'If that email exists, a reset link has been sent' });

    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000); // 1 hour

    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at)
       VALUES ($1,$2,$3)
       ON CONFLICT (user_id) DO UPDATE SET token=$2, expires_at=$3`,
      [rows[0].id, token, expires]
    );

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
    const resetUrl = `${frontendUrl}/${locale}/reset-password?token=${encodeURIComponent(token)}`;
    await sendEmail(email, 'Reset your Bagimdan password', emailTemplates.passwordReset(resetUrl));

    res.json({ message: 'If that email exists, a reset link has been sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to process request' });
  }
});

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  [body('token').notEmpty(), body('password').isLength({ min: 8 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { token, password } = req.body;
    try {
      const { rows } = await db.query(
        `SELECT user_id FROM password_reset_tokens
         WHERE token = $1 AND expires_at > NOW()`,
        [token]
      );
      if (!rows[0]) return res.status(400).json({ error: 'Invalid or expired reset token' });

      const passwordHash = await bcrypt.hash(password, 12);
      await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
        passwordHash,
        rows[0].user_id,
      ]);
      await db.query('DELETE FROM password_reset_tokens WHERE user_id = $1', [rows[0].user_id]);

      res.json({ message: 'Password reset successful' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to reset password' });
    }
  }
);

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res) => {
  const { first_name, last_name, phone } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE users SET first_name=$1, last_name=$2, phone=$3, updated_at=NOW()
       WHERE id=$4 RETURNING id, email, first_name, last_name, phone, role`,
      [first_name, last_name, phone, req.user.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// PUT /api/auth/change-password
router.put(
  '/change-password',
  authenticate,
  [body('current_password').notEmpty(), body('new_password').isLength({ min: 8 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { current_password, new_password } = req.body;
    try {
      const { rows } = await db.query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
      const valid = await bcrypt.compare(current_password, rows[0].password_hash);
      if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });

      const newHash = await bcrypt.hash(new_password, 12);
      await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [newHash, req.user.id]);
      res.json({ message: 'Password changed successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to change password' });
    }
  }
);

module.exports = router;
