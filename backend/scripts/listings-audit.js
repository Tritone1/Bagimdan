require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/database');

const BASE_URL = process.env.AUDIT_API_URL || 'http://localhost:5000';
const PASSWORD = 'ListingAudit@2026';
const EMAILS = {
  buyer: 'listing-audit-buyer@bagimdan.test',
  seller: 'listing-audit-seller@bagimdan.test',
};
const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` - ${detail}` : ''}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(name, path, options = {}) {
  const { token, expected = [200], body, ...fetchOptions } = options;
  const response = await fetch(`${BASE_URL}${path}`, {
    ...fetchOptions,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...fetchOptions.headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  const ok = expected.includes(response.status);
  record(name, ok, ok ? String(response.status) : `${response.status}: ${raw.slice(0, 160)}`);
  if (!ok) throw new Error(`${name} returned ${response.status}`);
  return { status: response.status, data };
}

async function cleanup() {
  await db.query('DELETE FROM users WHERE email = ANY($1::text[])', [Object.values(EMAILS)]);
}

async function createUsers() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const seller = await db.query(
    `INSERT INTO users
       (email, password_hash, first_name, last_name, role, phone, email_verified_at)
     VALUES ($1,$2,'Listing','Seller','farmer','+994501110002',NOW())
     RETURNING id`,
    [EMAILS.seller, passwordHash]
  );
  await db.query(
    `INSERT INTO farmer_profiles
       (user_id, farm_name, farm_location, farm_description, is_verified)
     VALUES ($1,'Listings Audit Farm','Baku','Temporary direct-contact audit profile',true)`,
    [seller.rows[0].id]
  );
  return { sellerId: seller.rows[0].id };
}

async function login(email) {
  const response = await request(`Sign in ${email}`, '/api/auth/login', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  assert(response.data?.accessToken, 'Login did not return an access token');
  return response.data.accessToken;
}

async function main() {
  await cleanup();
  const { sellerId } = await createUsers();

  const health = await request('Listings API health', '/health');
  assert(health.data?.marketplaceMode === 'listings', 'API is not in listings mode');

  const buyerRegistration = await request('Buyer creates an account', '/api/auth/register', {
    method: 'POST',
    expected: [201],
    body: {
      email: EMAILS.buyer,
      password: PASSWORD,
      first_name: 'Listing',
      last_name: 'Buyer',
      role: 'buyer',
      locale: 'en',
    },
  });
  assert(buyerRegistration.data?.accessToken, 'Buyer registration did not start a session');
  assert(buyerRegistration.data?.user?.role === 'buyer', 'Buyer registration returned the wrong role');
  const buyerToken = buyerRegistration.data.accessToken;
  const sellerToken = await login(EMAILS.seller);
  const categories = await request('Public categories', '/api/categories');
  assert(categories.data?.[0]?.id, 'No category is available');

  const buyRequest = await request('Buyer creates a buy request', '/api/products/buy-request', {
    token: buyerToken,
    method: 'POST',
    expected: [201],
    body: {
      name: `Looking for audit tomatoes ${Date.now()}`,
      description: 'Need fresh tomatoes for a temporary marketplace integration audit.',
      category_id: categories.data[0].id,
      price: 4.25,
      stock_quantity: 50,
      unit: 'kg',
    },
  });
  assert(buyRequest.data.listing_type === 'BUY', 'Created request is not marked BUY');
  assert(buyRequest.data.status === 'published', 'Created buy request is not visible');

  const filteredRequests = await request('Public list filters buy requests', '/api/products?type=buy');
  assert(
    filteredRequests.data.products.some(product => product.id === buyRequest.data.id),
    'Buy request did not appear in filtered results'
  );

  await request('Seller responds with a quote', `/api/products/${buyRequest.data.id}/respond`, {
    token: sellerToken,
    method: 'POST',
    expected: [201],
    body: {
      quote_price: 4,
      message: 'We can supply the requested tomatoes this week and arrange delivery.',
    },
  });

  const anonymousRequest = await request(
    'Anonymous request detail keeps responses private',
    `/api/products/${buyRequest.data.id}`
  );
  assert(anonymousRequest.data.response_count === '1', 'Public response count is incorrect');
  assert(!anonymousRequest.data.responses, 'Anonymous response exposed private seller details');

  const buyerRequest = await request(
    'Buyer sees seller responses',
    `/api/products/${buyRequest.data.id}`,
    { token: buyerToken }
  );
  assert(buyerRequest.data.responses?.length === 1, 'Buyer did not receive the seller response');
  assert(buyerRequest.data.responses[0].seller_phone === '+994501110002', 'Seller contact was not included for the buyer');

  const sellerResponses = await request(
    'Seller tracks sent responses',
    '/api/products/buy-requests/my-responses',
    { token: sellerToken }
  );
  assert(
    sellerResponses.data.responses.some(response => response.buy_request_id === buyRequest.data.id),
    'Seller response history did not include the quote'
  );

  const listing = await request('Seller creates moderated listing', '/api/products', {
    token: sellerToken,
    method: 'POST',
    expected: [201],
    body: {
      name: `Direct Contact Listing ${Date.now()}`,
      description: 'Temporary listing used to verify the advertising marketplace flow.',
      price: 7.5,
      stock_quantity: 20,
      unit: 'kg',
      category_id: categories.data[0].id,
      is_organic: true,
    },
  });
  assert(
    listing.data.status === 'pending_review',
    'A new listing was public before moderation'
  );
  await db.query(
    "UPDATE products SET status='published', updated_at=NOW() WHERE id=$1",
    [listing.data.id]
  );

  const publicListing = await request('Anonymous buyer reads public listing', `/api/products/${listing.data.id}`);
  assert(publicListing.data.contact_email === EMAILS.seller, 'Seller contact email was not published');
  assert(publicListing.data.contact_phone === '+994501110002', 'Seller contact phone was not published');
  assert(publicListing.data.farmer_user_id === sellerId, 'Seller identity was not attached to listing');

  const sellerProfile = await request('Anonymous buyer reads public seller profile', `/api/stores/${sellerId}`);
  assert(sellerProfile.data.contact_email === EMAILS.seller, 'Seller profile email was not published');
  assert(sellerProfile.data.contact_phone === '+994501110002', 'Seller profile phone was not published');

  await request('Anonymous saved-listing API requires authentication', '/api/wishlist/add', {
    method: 'POST',
    expected: [401],
    body: { product_id: listing.data.id },
  });

  for (const [name, path, method, body] of [
    ['Cart is deferred', '/api/cart', 'GET'],
    ['Orders are deferred', '/api/orders', 'GET'],
    ['Payments are deferred', '/api/payments/config', 'GET'],
    ['Comparison is removed', '/api/comparison/compare', 'POST', { productIds: [listing.data.id] }],
  ]) {
    const response = await request(name, path, { method, body, expected: [410] });
    assert(response.data?.code === 'LISTINGS_ONLY', `${name} did not return listings-only code`);
  }

  await request('Seller updates listing', `/api/products/${listing.data.id}`, {
    token: sellerToken,
    method: 'PUT',
    body: { description: 'Updated advertising listing description.' },
  });
  await request('Seller archives listing', `/api/products/${listing.data.id}`, {
    token: sellerToken,
    method: 'DELETE',
  });
  await request('Archived listing is hidden publicly', `/api/products/${listing.data.id}`, {
    expected: [404],
  });
}

(async () => {
  let failed = false;
  try {
    await main();
  } catch (error) {
    failed = true;
    console.error(`AUDIT STOPPED: ${error.message}`);
  } finally {
    try {
      await cleanup();
    } catch (error) {
      failed = true;
      console.error(`CLEANUP FAILED: ${error.message}`);
    }
    await db.pool.end();
  }

  const passed = results.filter(result => result.ok).length;
  const failures = results.filter(result => !result.ok);
  console.log(`SUMMARY ${passed}/${results.length} checks passed`);
  process.exitCode = failed || failures.length ? 1 : 0;
})();
