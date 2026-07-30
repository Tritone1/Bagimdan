const jwt = require('jsonwebtoken');
const db = require('../config/database');

/**
 * Verify JWT and attach user to req.user
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.sessionId) {
      return res.status(401).json({ error: 'Session is no longer valid' });
    }

    const { rows } = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role,
              u.is_active, u.email_verified_at
       FROM users u
       JOIN refresh_sessions rs
         ON rs.id=$2
        AND rs.user_id=u.id
        AND rs.revoked_at IS NULL
        AND rs.expires_at > NOW()
       WHERE u.id=$1`,
      [decoded.userId, decoded.sessionId]
    );

    if (!rows[0]) return res.status(401).json({ error: 'Session is no longer valid' });
    if (!rows[0].is_active) return res.status(403).json({ error: 'Account is deactivated' });

    req.user = { ...rows[0], userId: rows[0].id };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

/**
 * Require a specific role
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

const requireFarmer = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (!['farmer', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  if (req.user.role === 'farmer' && !req.user.email_verified_at) {
    return res.status(403).json({
      error: 'Verify your email before using seller features.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }
  return next();
};
const requireAdmin = requireRole('admin');
const requireBuyer = requireRole('buyer', 'admin');

const optionalAuthenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

  try {
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.sessionId) return next();
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role,
              u.is_active, u.email_verified_at
       FROM users u
       JOIN refresh_sessions rs
         ON rs.id=$2
        AND rs.user_id=u.id
        AND rs.revoked_at IS NULL
        AND rs.expires_at > NOW()
       WHERE u.id=$1`,
      [decoded.userId, decoded.sessionId]
    );
    if (rows[0]?.is_active) {
      req.user = { ...rows[0], userId: rows[0].id };
    }
  } catch {
    // Optional authentication deliberately ignores missing, invalid, and expired tokens.
  }
  next();
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireRole,
  requireFarmer,
  requireAdmin,
  requireBuyer,
  // Compatibility names used by the commerce modules imported from the thesis app.
  authMiddleware: authenticate,
  optionalAuthMiddleware: optionalAuthenticate,
  adminMiddleware: requireAdmin,
};
