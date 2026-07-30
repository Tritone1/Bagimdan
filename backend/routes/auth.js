const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { sendEmail, emailTemplates } = require('../config/email');
const { authenticate } = require('../middleware/auth');
const {
  loginLimiter,
  registrationLimiter,
  resendVerificationLimiter,
  forgotPasswordLimiter,
} = require('../middleware/authRateLimits');
const {
  SessionError,
  createSession,
  rotateSession,
  revokeSessionFromToken,
  revokeAllUserSessions,
} = require('../services/sessionService');

const router = express.Router();
const REFRESH_COOKIE_NAME = 'bagimdan_refresh';

const isNativeClient = (req) =>
  !req.get('origin') && req.get('x-bagimdan-client') === 'mobile';

const refreshCookieOptions = () => {
  const secure =
    process.env.NODE_ENV === 'production' ||
    process.env.REFRESH_COOKIE_SECURE === 'true';
  const configuredSameSite = String(
    process.env.REFRESH_COOKIE_SAME_SITE || 'lax'
  ).toLowerCase();
  const sameSite = ['strict', 'lax', 'none'].includes(configuredSameSite)
    ? configuredSameSite
    : 'lax';

  return {
    httpOnly: true,
    secure,
    sameSite: sameSite === 'none' && !secure ? 'lax' : sameSite,
    path: '/api/auth',
  };
};

const setRefreshCookie = (res, refreshToken) => {
  const decoded = jwt.decode(refreshToken);
  const maxAge = decoded?.exp
    ? Math.max(0, decoded.exp * 1000 - Date.now())
    : 30 * 24 * 60 * 60 * 1000;

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...refreshCookieOptions(),
    maxAge,
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions());
};

const readCookie = (req, name) => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  for (const item of cookieHeader.split(';')) {
    const separator = item.indexOf('=');
    if (separator === -1) continue;
    const key = item.slice(0, separator).trim();
    if (key !== name) continue;
    try {
      return decodeURIComponent(item.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
};

const getRefreshToken = (req) =>
  readCookie(req, REFRESH_COOKIE_NAME) ||
  (isNativeClient(req) ? req.body?.refreshToken : null);

const sendAuthenticatedResponse = (req, res, tokens, payload = {}) => {
  if (!isNativeClient(req)) setRefreshCookie(res, tokens.refreshToken);
  return res.json({
    ...payload,
    accessToken: tokens.accessToken,
    ...(isNativeClient(req) ? { refreshToken: tokens.refreshToken } : {}),
  });
};

const hashOneTimeToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const createEmailVerificationToken = async (queryable, userId) => {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashOneTimeToken(token);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await queryable.query(
    `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at, created_at)
     VALUES ($1,$2,$3,NOW())
     ON CONFLICT (user_id) DO UPDATE
     SET token_hash=EXCLUDED.token_hash, expires_at=EXCLUDED.expires_at, created_at=NOW()`,
    [userId, tokenHash, expiresAt]
  );
  return token;
};

const sendSellerVerificationEmail = async ({ email, firstName, token, locale = 'en' }) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
  const verificationUrl = `${frontendUrl}/${locale}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;
  return sendEmail(
    email,
    'Verify your Bağımdan seller email',
    emailTemplates.verifySellerEmail(firstName, verificationUrl)
  );
};

// POST /api/auth/register
router.post(
  '/register',
  registrationLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('first_name').trim().notEmpty().isLength({ max: 100 }),
    body('last_name').trim().notEmpty().isLength({ max: 100 }),
    body('role').optional().equals('farmer').withMessage('Only seller accounts can be registered'),
    body('locale').optional().isIn(['en', 'az', 'ru']),
    body('phone').optional({ nullable: true }).trim().isLength({ max: 30 }),
    body('phone').custom((value) => {
      if (!String(value || '').trim()) {
        throw new Error('A public contact phone is required for sellers');
      }
      return true;
    }),
    body('farm_name').custom((value) => {
      if (!String(value || '').trim()) {
        throw new Error('A seller or farm name is required');
      }
      return true;
    }),
    body('farm_location')
      .trim()
      .notEmpty()
      .withMessage('Choose a city or district in Azerbaijan')
      .isLength({ max: 150 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const {
      email,
      password,
      first_name,
      last_name,
      phone,
      locale = 'en',
    } = req.body;
    const role = 'farmer';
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
        `INSERT INTO users
           (email, password_hash, first_name, last_name, role, phone, email_verified_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING id, email, first_name, last_name, role, phone, email_verified_at`,
        [
          email,
          passwordHash,
          first_name,
          last_name,
          role,
          phone || null,
          null,
        ]
      );
      const user = rows[0];
      let verificationToken = null;

      const { farm_name, farm_location, farm_description } = req.body;
      await client.query(
        `INSERT INTO farmer_profiles (user_id, farm_name, farm_location, farm_description)
         VALUES ($1,$2,$3,$4)`,
        [user.id, farm_name.trim(), farm_location || '', farm_description || '']
      );
      verificationToken = await createEmailVerificationToken(client, user.id);

      await client.query('COMMIT');

      let emailSent = false;
      try {
        const info = await sendSellerVerificationEmail({
          email,
          firstName: first_name,
          token: verificationToken,
          locale,
        });
        emailSent = !info?.skipped;
      } catch (emailError) {
        console.error('Seller verification email failed:', emailError.message);
      }
      return res.status(201).json({
        user,
        requiresEmailVerification: true,
        emailSent,
        message: emailSent
          ? 'Check your email to verify your seller account before signing in.'
          : 'Seller account created, but email delivery is not configured. Configure SMTP and resend the verification email.',
      });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error(err);
      return res.status(500).json({ error: 'Registration failed' });
    } finally {
      client.release();
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  loginLimiter,
  [body('email').isEmail().normalizeEmail(), body('password').notEmpty()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const { rows } = await db.query(
        `SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name, u.role,
                u.is_active, u.email_verified_at,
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
      if (user.role === 'buyer') {
        return res.status(403).json({
          error: 'Buyer accounts are no longer needed. Browse listings and contact sellers without signing in.',
          code: 'BUYER_ACCOUNT_NOT_REQUIRED',
        });
      }
      if (user.role === 'farmer' && !user.email_verified_at) {
        return res.status(403).json({
          error: 'Verify your email before signing in to your seller account.',
          code: 'EMAIL_NOT_VERIFIED',
          email: user.email,
        });
      }

      const tokens = await createSession(db, req, user.id);
      delete user.password_hash;
      return sendAuthenticatedResponse(req, res, tokens, { user });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Login failed' });
    }
  }
);

// POST /api/auth/verify-email
router.post(
  '/verify-email',
  [body('email').isEmail().normalizeEmail(), body('token').isLength({ min: 64, max: 64 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const tokenHash = hashOneTimeToken(req.body.token);
      const { rows } = await client.query(
        `SELECT u.id
         FROM email_verification_tokens evt
         JOIN users u ON u.id = evt.user_id
         WHERE u.email = $1 AND evt.token_hash = $2 AND evt.expires_at > NOW()
         FOR UPDATE`,
        [req.body.email, tokenHash]
      );
      if (!rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'This verification link is invalid or has expired.' });
      }

      const verified = await client.query(
        `UPDATE users SET email_verified_at=NOW(), updated_at=NOW()
         WHERE id=$1
         RETURNING id, email, first_name, last_name, role, phone, email_verified_at`,
        [rows[0].id]
      );
      await client.query('DELETE FROM email_verification_tokens WHERE user_id=$1', [rows[0].id]);
      const tokens = await createSession(client, req, rows[0].id);
      await client.query('COMMIT');

      return sendAuthenticatedResponse(req, res, tokens, {
        message: 'Email verified successfully.',
        user: verified.rows[0],
      });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error(err);
      return res.status(500).json({ error: 'Failed to verify email' });
    } finally {
      client.release();
    }
  }
);

// POST /api/auth/resend-verification
router.post(
  '/resend-verification',
  resendVerificationLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('locale').optional().isIn(['en', 'az', 'ru']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const genericMessage = 'If an unverified seller account exists, a new verification email has been sent.';
    try {
      const { rows } = await db.query(
        `SELECT id, email, first_name, role, email_verified_at
         FROM users WHERE email=$1 AND is_active=true`,
        [req.body.email]
      );
      const user = rows[0];
      if (!user || user.role !== 'farmer' || user.email_verified_at) {
        return res.json({ message: genericMessage });
      }

      const token = await createEmailVerificationToken(db, user.id);
      const info = await sendSellerVerificationEmail({
        email: user.email,
        firstName: user.first_name,
        token,
        locale: req.body.locale || 'en',
      });
      if (info?.skipped) {
        return res.status(503).json({
          error: 'Email delivery is not configured on the server.',
          code: 'EMAIL_NOT_CONFIGURED',
        });
      }
      return res.json({ message: genericMessage });
    } catch (err) {
      console.error('Resend verification failed:', err.message);
      return res.status(503).json({
        error: 'Verification email could not be sent. Check the email configuration and try again.',
      });
    }
  }
);

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.phone,
              u.email_verified_at, u.created_at,
              fp.farm_name, fp.farm_location, fp.farm_description,
              fp.is_verified as farm_verified, fp.profile_image as farm_image
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (rows[0]?.role === 'buyer') {
      return res.status(403).json({
        error: 'Buyer accounts are no longer needed.',
        code: 'BUYER_ACCOUNT_NOT_REQUIRED',
      });
    }
    return res.json(rows[0]);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  const refreshToken = getRefreshToken(req);
  if (!refreshToken) {
    clearRefreshCookie(res);
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const { user, tokens } = await rotateSession(req, refreshToken);
    if (user.role === 'buyer') {
      await revokeSessionFromToken(tokens.refreshToken, 'buyer_account');
      clearRefreshCookie(res);
      return res.status(403).json({
        error: 'Buyer accounts are no longer needed.',
        code: 'BUYER_ACCOUNT_NOT_REQUIRED',
      });
    }
    if (user.role === 'farmer' && !user.email_verified_at) {
      await revokeSessionFromToken(tokens.refreshToken, 'email_not_verified');
      clearRefreshCookie(res);
      return res.status(403).json({
        error: 'Verify your email before signing in to your seller account.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    return sendAuthenticatedResponse(req, res, tokens);
  } catch (error) {
    clearRefreshCookie(res);
    return res.status(error instanceof SessionError ? error.status : 401).json({
      error: error instanceof SessionError ? error.message : 'Invalid refresh token',
      ...(error instanceof SessionError ? { code: error.code } : {}),
    });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  await revokeSessionFromToken(getRefreshToken(req), 'logout');
  clearRefreshCookie(res);
  return res.json({ message: 'Logged out successfully' });
});

// POST /api/auth/forgot-password
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('locale').optional().isIn(['en', 'az']),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { email, locale = 'en' } = req.body;
      const { rows } = await db.query('SELECT id FROM users WHERE email = $1', [email]);
      const genericMessage = 'If that email exists, a reset link has been sent';
      if (!rows[0]) return res.json({ message: genericMessage });

      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashOneTimeToken(token);
      const expires = new Date(Date.now() + 60 * 60 * 1000);
      await db.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1,$2,$3)
         ON CONFLICT (user_id) DO UPDATE
         SET token_hash=EXCLUDED.token_hash,
             expires_at=EXCLUDED.expires_at,
             created_at=NOW()`,
        [rows[0].id, tokenHash, expires]
      );

      const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
      const resetUrl = `${frontendUrl}/${locale}/reset-password?token=${encodeURIComponent(token)}`;
      await sendEmail(email, 'Reset your Bağımdan password', emailTemplates.passwordReset(resetUrl));
      return res.json({ message: genericMessage });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to process request' });
    }
  }
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  [body('token').notEmpty(), body('password').isLength({ min: 8 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const tokenHash = hashOneTimeToken(req.body.token);
      const { rows } = await client.query(
        `SELECT user_id FROM password_reset_tokens
         WHERE token_hash = $1 AND expires_at > NOW()
         FOR UPDATE`,
        [tokenHash]
      );
      if (!rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Invalid or expired reset token' });
      }

      const passwordHash = await bcrypt.hash(req.body.password, 12);
      await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
        passwordHash,
        rows[0].user_id,
      ]);
      await client.query(
        'DELETE FROM password_reset_tokens WHERE user_id = $1',
        [rows[0].user_id]
      );
      await revokeAllUserSessions(rows[0].user_id, 'password_reset', client);
      await client.query('COMMIT');
      clearRefreshCookie(res);
      return res.json({ message: 'Password reset successful' });
    } catch {
      await client.query('ROLLBACK').catch(() => undefined);
      return res.status(500).json({ error: 'Failed to reset password' });
    } finally {
      client.release();
    }
  }
);

// PUT /api/auth/profile
router.put(
  '/profile',
  authenticate,
  [
    body('first_name').trim().notEmpty().isLength({ max: 100 }),
    body('last_name').trim().notEmpty().isLength({ max: 100 }),
    body('phone').optional({ nullable: true }).trim().isLength({ max: 30 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { rows } = await db.query(
        `UPDATE users
         SET first_name=$1, last_name=$2, phone=$3, updated_at=NOW()
         WHERE id=$4
         RETURNING id, email, first_name, last_name, phone, role, email_verified_at`,
        [req.body.first_name, req.body.last_name, req.body.phone || null, req.user.id]
      );
      return res.json(rows[0]);
    } catch {
      return res.status(500).json({ error: 'Failed to update profile' });
    }
  }
);

// PUT /api/auth/change-password
router.put(
  '/change-password',
  authenticate,
  [body('current_password').notEmpty(), body('new_password').isLength({ min: 8 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { rows } = await db.query(
        'SELECT password_hash FROM users WHERE id=$1',
        [req.user.id]
      );
      const valid = await bcrypt.compare(req.body.current_password, rows[0].password_hash);
      if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });

      const newHash = await bcrypt.hash(req.body.new_password, 12);
      await db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [newHash, req.user.id]);
      await revokeAllUserSessions(req.user.id, 'password_change');
      clearRefreshCookie(res);
      return res.json({
        message: 'Password changed successfully. Sign in again with your new password.',
        requiresLogin: true,
      });
    } catch {
      return res.status(500).json({ error: 'Failed to change password' });
    }
  }
);

module.exports = router;
