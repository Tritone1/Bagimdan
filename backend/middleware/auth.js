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

    const { rows } = await db.query(
      'SELECT id, email, first_name, last_name, role, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (!rows[0]) return res.status(401).json({ error: 'User not found' });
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

const requireFarmer = requireRole('farmer', 'admin');
const requireAdmin = requireRole('admin');
const requireBuyer = requireRole('buyer', 'admin');

const optionalAuthenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

  try {
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await db.query(
      'SELECT id, email, first_name, last_name, role, is_active FROM users WHERE id = $1',
      [decoded.userId]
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
