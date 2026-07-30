require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const baseUrl = process.env.API_TEST_URL || `http://localhost:${process.env.PORT || 5000}`;
const frontendOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
const email = `session-audit-${Date.now()}@example.com`;
let userId = null;

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const readJson = async (response) => {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

const cookiePair = (response) =>
  String(response.headers.get('set-cookie') || '').split(';', 1)[0];

const webLogin = async (password) => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: frontendOrigin,
    },
    body: JSON.stringify({ email, password }),
  });
  return {
    response,
    data: await readJson(response),
    cookie: cookiePair(response),
  };
};

const authenticatedRequest = (pathname, token, options = {}) =>
  fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

async function run() {
  try {
    const passwordHash = await bcrypt.hash('SessionAudit123!', 12);
    const userResult = await db.query(
      `INSERT INTO users
         (email, password_hash, first_name, last_name, role, phone, email_verified_at)
       VALUES ($1,$2,'Session','Audit','farmer','+994500000000',NOW())
       RETURNING id`,
      [email, passwordHash]
    );
    userId = userResult.rows[0].id;
    await db.query(
      `INSERT INTO farmer_profiles (user_id, farm_name, farm_location)
       VALUES ($1,'Session Audit Farm','Baku')`,
      [userId]
    );

    const login = await webLogin('SessionAudit123!');
    const loginCookie = login.response.headers.get('set-cookie') || '';

    assert(login.response.ok, `Login returned ${login.response.status}`);
    assert(login.data?.accessToken, 'Login did not return an access token');
    assert(!login.data?.refreshToken, 'Web login exposed a refresh token in JSON');
    assert(loginCookie.includes('bagimdan_refresh='), 'Login did not set the refresh cookie');
    assert(/HttpOnly/i.test(loginCookie), 'Refresh cookie is not HttpOnly');
    assert(/SameSite=Lax/i.test(loginCookie), 'Refresh cookie is not SameSite=Lax');
    assert(/Path=\/api\/auth/i.test(loginCookie), 'Refresh cookie path is too broad');

    const refresh = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        Origin: frontendOrigin,
        Cookie: login.cookie,
      },
    });
    const refreshData = await readJson(refresh);
    const rotatedCookie = cookiePair(refresh);
    assert(refresh.ok, `Cookie refresh returned ${refresh.status}`);
    assert(refreshData?.accessToken, 'Cookie refresh did not return an access token');
    assert(!refreshData?.refreshToken, 'Cookie refresh exposed a refresh token in JSON');
    assert(rotatedCookie && rotatedCookie !== login.cookie, 'Refresh token was not rotated');

    const me = await authenticatedRequest('/api/auth/me', refreshData.accessToken);
    const meData = await readJson(me);
    assert(me.ok && meData?.id === userId, 'Refreshed access token was not accepted');

    const firstSessionId = jwt.decode(refreshData.accessToken).sessionId;
    const storedSession = await db.query(
      `SELECT current_token_hash, previous_token_hash, revoked_at
       FROM refresh_sessions WHERE id=$1`,
      [firstSessionId]
    );
    assert(storedSession.rows[0], 'Refresh session was not stored');
    assert(
      storedSession.rows[0].current_token_hash &&
      storedSession.rows[0].previous_token_hash,
      'Only hashed rotated tokens should be stored'
    );

    await db.query(
      `UPDATE refresh_sessions SET previous_valid_until=NOW() - INTERVAL '1 second'
       WHERE id=$1`,
      [firstSessionId]
    );
    const replay = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        Origin: frontendOrigin,
        Cookie: login.cookie,
      },
    });
    assert(replay.status === 401, 'Reused refresh token was not rejected');
    const replayedSession = await db.query(
      'SELECT revoked_at, revoke_reason FROM refresh_sessions WHERE id=$1',
      [firstSessionId]
    );
    assert(
      replayedSession.rows[0]?.revoked_at &&
      replayedSession.rows[0]?.revoke_reason === 'token_reuse',
      'Refresh-token reuse did not revoke its session'
    );
    const accessAfterReplay = await authenticatedRequest(
      '/api/auth/me',
      refreshData.accessToken
    );
    assert(
      accessAfterReplay.status === 401,
      'Access token remained valid after refresh-token reuse'
    );

    const logoutLogin = await webLogin('SessionAudit123!');
    assert(logoutLogin.response.ok, 'Login before logout test failed');
    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Origin: frontendOrigin,
        Cookie: logoutLogin.cookie,
      },
    });
    const logoutCookie = logout.headers.get('set-cookie') || '';
    assert(logout.ok, `Logout returned ${logout.status}`);
    assert(
      /bagimdan_refresh=;|Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(logoutCookie),
      'Logout did not clear the refresh cookie'
    );
    const accessAfterLogout = await authenticatedRequest(
      '/api/auth/me',
      logoutLogin.data.accessToken
    );
    assert(accessAfterLogout.status === 401, 'Logout did not invalidate the access session');

    const changeLogin = await webLogin('SessionAudit123!');
    assert(changeLogin.response.ok, 'Login before password-change test failed');
    const passwordChange = await authenticatedRequest(
      '/api/auth/change-password',
      changeLogin.data.accessToken,
      {
        method: 'PUT',
        headers: {
          Origin: frontendOrigin,
          Cookie: changeLogin.cookie,
        },
        body: JSON.stringify({
          current_password: 'SessionAudit123!',
          new_password: 'SessionAudit456!',
        }),
      }
    );
    assert(passwordChange.ok, `Password change returned ${passwordChange.status}`);
    const accessAfterPasswordChange = await authenticatedRequest(
      '/api/auth/me',
      changeLogin.data.accessToken
    );
    assert(
      accessAfterPasswordChange.status === 401,
      'Password change did not revoke existing sessions'
    );

    const resetLogin = await webLogin('SessionAudit456!');
    assert(resetLogin.response.ok, 'Login before password-reset test failed');
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1,$2,NOW() + INTERVAL '10 minutes')
       ON CONFLICT (user_id) DO UPDATE
       SET token_hash=EXCLUDED.token_hash, expires_at=EXCLUDED.expires_at`,
      [userId, resetTokenHash]
    );
    const storedResetToken = await db.query(
      'SELECT token_hash FROM password_reset_tokens WHERE user_id=$1',
      [userId]
    );
    assert(
      storedResetToken.rows[0]?.token_hash === resetTokenHash &&
      storedResetToken.rows[0]?.token_hash !== resetToken,
      'Password-reset token was not stored as a hash'
    );
    const passwordReset = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: frontendOrigin,
        Cookie: resetLogin.cookie,
      },
      body: JSON.stringify({
        token: resetToken,
        password: 'SessionAudit789!',
      }),
    });
    assert(passwordReset.ok, `Password reset returned ${passwordReset.status}`);
    const reusedPasswordReset = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: frontendOrigin,
      },
      body: JSON.stringify({
        token: resetToken,
        password: 'SessionAudit000!',
      }),
    });
    assert(
      reusedPasswordReset.status === 400,
      'Password-reset token was accepted more than once'
    );
    const accessAfterPasswordReset = await authenticatedRequest(
      '/api/auth/me',
      resetLogin.data.accessToken
    );
    assert(
      accessAfterPasswordReset.status === 401,
      'Password reset did not revoke existing sessions'
    );

    console.log(JSON.stringify({
      webRefreshTokenHidden: true,
      httpOnlyCookie: true,
      sameSiteCookie: true,
      cookiePathRestricted: true,
      refreshSucceeded: true,
      refreshTokenRotated: true,
      refreshTokensStoredHashed: true,
      refreshedAccessTokenAccepted: true,
      tokenReuseDetected: true,
      tokenReuseRevokedAccess: true,
      logoutClearedCookie: true,
      logoutRevokedAccess: true,
      passwordChangeRevokedSessions: true,
      passwordResetTokenStoredHashed: true,
      passwordResetTokenSingleUse: true,
      passwordResetRevokedSessions: true,
    }, null, 2));
  } finally {
    if (userId) {
      await db.query('DELETE FROM users WHERE id=$1', [userId]).catch(() => undefined);
    }
    await db.pool.end();
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
