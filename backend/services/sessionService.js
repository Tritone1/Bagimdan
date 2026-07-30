const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const ROTATION_GRACE_MS = 10 * 1000;

class SessionError extends Error {
  constructor(message, status = 401, code = 'INVALID_SESSION') {
    super(message);
    this.name = 'SessionError';
    this.status = status;
    this.code = code;
  }
}

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const safeHashEqual = (left, right) => {
  if (!left || !right || left.length !== right.length) return false;
  return crypto.timingSafeEqual(Buffer.from(left), Buffer.from(right));
};

const requestMetadata = (req) => ({
  userAgent: String(req.get('user-agent') || '').slice(0, 500) || null,
  ipAddress: String(req.ip || req.socket?.remoteAddress || '').slice(0, 64) || null,
});

const signAccessToken = (userId, sessionId) =>
  jwt.sign(
    { userId, sessionId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );

const signRefreshToken = (userId, sessionId, absoluteExpiry = null) => {
  const options = { jwtid: crypto.randomUUID() };
  if (absoluteExpiry) {
    options.expiresIn = Math.max(
      1,
      Math.floor((new Date(absoluteExpiry).getTime() - Date.now()) / 1000)
    );
  } else {
    options.expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '30d';
  }

  return jwt.sign(
    { userId, sessionId },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    options
  );
};

const createSession = async (queryable, req, userId) => {
  const sessionId = crypto.randomUUID();
  const refreshToken = signRefreshToken(userId, sessionId);
  const decoded = jwt.decode(refreshToken);
  const expiresAt = new Date(decoded.exp * 1000);
  const { userAgent, ipAddress } = requestMetadata(req);

  await queryable.query(
    `INSERT INTO refresh_sessions
       (id, user_id, current_token_hash, expires_at, user_agent, ip_address)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [sessionId, userId, hashToken(refreshToken), expiresAt, userAgent, ipAddress]
  );

  return {
    accessToken: signAccessToken(userId, sessionId),
    refreshToken,
  };
};

const rotateSession = async (req, refreshToken) => {
  let decoded;
  try {
    decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );
  } catch {
    throw new SessionError('Invalid refresh token');
  }

  if (!decoded.userId || !decoded.sessionId) {
    throw new SessionError('Invalid refresh token');
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT rs.*, u.role, u.email_verified_at, u.is_active
       FROM refresh_sessions rs
       JOIN users u ON u.id = rs.user_id
       WHERE rs.id=$1 AND rs.user_id=$2
       FOR UPDATE OF rs`,
      [decoded.sessionId, decoded.userId]
    );
    const session = rows[0];
    if (!session) throw new SessionError('Invalid refresh token');

    if (!session.is_active) {
      await client.query(
        `UPDATE refresh_sessions
         SET revoked_at=COALESCE(revoked_at,NOW()), revoke_reason='account_inactive'
         WHERE id=$1`,
        [session.id]
      );
      await client.query('COMMIT');
      throw new SessionError('Invalid refresh token');
    }

    if (session.revoked_at || new Date(session.expires_at).getTime() <= Date.now()) {
      throw new SessionError('Session expired');
    }

    const presentedHash = hashToken(refreshToken);
    const matchesCurrent = safeHashEqual(presentedHash, session.current_token_hash);
    const matchesRecentPrevious =
      safeHashEqual(presentedHash, session.previous_token_hash) &&
      session.previous_valid_until &&
      new Date(session.previous_valid_until).getTime() > Date.now();

    if (!matchesCurrent && !matchesRecentPrevious) {
      await client.query(
        `UPDATE refresh_sessions
         SET revoked_at=NOW(), revoke_reason='token_reuse'
         WHERE id=$1 AND revoked_at IS NULL`,
        [session.id]
      );
      await client.query('COMMIT');
      throw new SessionError('Refresh token reuse detected');
    }

    const newRefreshToken = signRefreshToken(
      decoded.userId,
      session.id,
      session.expires_at
    );
    const { userAgent, ipAddress } = requestMetadata(req);
    await client.query(
      `UPDATE refresh_sessions
       SET previous_token_hash=current_token_hash,
           previous_valid_until=NOW() + ($2 * INTERVAL '1 millisecond'),
           current_token_hash=$1,
           last_used_at=NOW(),
           user_agent=$3,
           ip_address=$4
       WHERE id=$5`,
      [
        hashToken(newRefreshToken),
        ROTATION_GRACE_MS,
        userAgent,
        ipAddress,
        session.id,
      ]
    );
    await client.query('COMMIT');

    return {
      user: {
        id: decoded.userId,
        role: session.role,
        email_verified_at: session.email_verified_at,
      },
      tokens: {
        accessToken: signAccessToken(decoded.userId, session.id),
        refreshToken: newRefreshToken,
      },
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error instanceof SessionError
      ? error
      : new SessionError('Invalid refresh token');
  } finally {
    client.release();
  }
};

const revokeSessionFromToken = async (refreshToken, reason = 'logout') => {
  if (!refreshToken) return;
  try {
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { ignoreExpiration: true }
    );
    if (!decoded.sessionId || !decoded.userId) return;
    await db.query(
      `UPDATE refresh_sessions
       SET revoked_at=COALESCE(revoked_at,NOW()),
           revoke_reason=COALESCE(revoke_reason,$1)
       WHERE id=$2 AND user_id=$3`,
      [reason, decoded.sessionId, decoded.userId]
    );
  } catch {
    // Invalid cookies are still cleared by the route.
  }
};

const revokeAllUserSessions = (userId, reason, queryable = db) =>
  queryable.query(
    `UPDATE refresh_sessions
     SET revoked_at=COALESCE(revoked_at,NOW()),
         revoke_reason=COALESCE(revoke_reason,$2)
     WHERE user_id=$1`,
    [userId, reason]
  );

module.exports = {
  SessionError,
  createSession,
  rotateSession,
  revokeSessionFromToken,
  revokeAllUserSessions,
};
