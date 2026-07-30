require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../config/database');

const baseUrl = process.env.API_TEST_URL || `http://localhost:${process.env.PORT || 5000}`;
const email = `seller-audit-${Date.now()}@example.com`;
let userId = null;
let uploadedFile = null;

const request = async (pathname, options = {}) => {
  const response = await fetch(`${baseUrl}${pathname}`, options);
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  return { response, data };
};

const jsonRequest = (pathname, method, body, token) => request(pathname, {
  method,
  headers: {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  },
  body: JSON.stringify(body),
});

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

async function run() {
  try {
    const registration = await jsonRequest('/api/auth/register', 'POST', {
      email,
      password: 'AuditPassword123!',
      first_name: 'Audit',
      last_name: 'Seller',
      phone: '+994500000000',
      farm_name: 'Audit Farm',
      farm_location: 'Baku',
      locale: 'en',
    });
    assert(registration.response.status === 201, `Registration returned ${registration.response.status}`);
    assert(registration.data.user.role === 'farmer', 'Registration did not create a seller account');
    assert(registration.data.requiresEmailVerification === true, 'Seller verification was not required');
    assert(!registration.data.accessToken, 'Unverified seller received an access token');
    userId = registration.data.user.id;

    const blockedLogin = await jsonRequest('/api/auth/login', 'POST', {
      email,
      password: 'AuditPassword123!',
    });
    assert(blockedLogin.response.status === 403, 'Unverified seller login was not blocked');
    assert(blockedLogin.data.code === 'EMAIL_NOT_VERIFIED', 'Missing EMAIL_NOT_VERIFIED response code');

    const tokenRows = await db.query(
      'SELECT COUNT(*)::int AS count FROM email_verification_tokens WHERE user_id=$1',
      [userId]
    );
    assert(tokenRows.rows[0].count === 1, 'Verification token was not stored');

    const rawVerificationToken = crypto.randomBytes(32).toString('hex');
    const verificationHash = crypto
      .createHash('sha256')
      .update(rawVerificationToken)
      .digest('hex');
    await db.query(
      `UPDATE email_verification_tokens
       SET token_hash=$1, expires_at=NOW() + INTERVAL '10 minutes'
       WHERE user_id=$2`,
      [verificationHash, userId]
    );
    const verification = await jsonRequest('/api/auth/verify-email', 'POST', {
      email,
      token: rawVerificationToken,
    });
    assert(verification.response.ok, `Email verification returned ${verification.response.status}`);
    assert(verification.data.user.email_verified_at, 'Email verification timestamp was not set');
    const token = verification.data.accessToken;

    const profile = await jsonRequest('/api/auth/profile', 'PUT', {
      first_name: 'Updated',
      last_name: 'Seller',
      phone: '+994501111111',
    }, token);
    assert(profile.response.ok, `Profile update returned ${profile.response.status}`);
    assert(profile.data.first_name === 'Updated', 'Profile update was not persisted');

    const category = await db.query(
      'SELECT id FROM categories WHERE is_active=true ORDER BY sort_order LIMIT 1'
    );
    assert(category.rows[0], 'No agricultural category is available');

    const product = await jsonRequest('/api/products', 'POST', {
      name: 'Audit farm apples',
      description: 'Fresh apples grown on the audit farm for automated workflow testing.',
      price: 2.5,
      stock_quantity: 10,
      unit: 'kg',
      category_id: category.rows[0].id,
    }, token);
    assert(product.response.status === 201, `Product creation returned ${product.response.status}`);
    assert(product.data.status === 'pending_review', 'Product was visible before image moderation');

    const imagePath = path.resolve(__dirname, '..', '..', 'mobile-expo', 'assets', 'images', 'icon.png');
    const form = new FormData();
    form.append('product_id', product.data.id);
    form.append('is_primary', 'true');
    form.append('image', new Blob([fs.readFileSync(imagePath)], { type: 'image/png' }), 'audit.png');
    const upload = await request('/api/uploads/product-image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    assert(upload.response.ok, `Image upload returned ${upload.response.status}`);
    assert(upload.data.moderation, 'Image upload did not trigger product moderation');
    assert(upload.data.moderation.status !== 'published', 'Non-product audit image was published');
    uploadedFile = path.resolve(
      __dirname,
      '..',
      'public',
      'uploads',
      path.basename(upload.data.url)
    );

    console.log(JSON.stringify({
      sellerRegistrationRequiresVerification: true,
      sellerOnlyRegistration: true,
      unverifiedLoginBlocked: true,
      verificationEndpointPassed: true,
      profileUpdatePassed: true,
      productCreatedHidden: true,
      imageModerationTriggered: true,
      moderationStatus: upload.data.moderation.status,
      moderationDecision: upload.data.moderation.decision,
      moderationReason: upload.data.moderation.reason,
    }, null, 2));
  } finally {
    if (userId) await db.query('DELETE FROM users WHERE id=$1', [userId]).catch(() => undefined);
    if (uploadedFile) await fs.promises.unlink(uploadedFile).catch(() => undefined);
    await db.pool.end();
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
