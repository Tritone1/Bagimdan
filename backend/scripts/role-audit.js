require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/database');

const BASE_URL = process.env.AUDIT_API_URL || 'http://localhost:5000';
const PASSWORD = 'AuditOnly@2026';
const EMAILS = {
  buyer: 'audit-buyer@bagimdan.test',
  farmer: 'audit-farmer@bagimdan.test',
  intruder: 'audit-intruder@bagimdan.test',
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
  const accepted = expected.includes(response.status);
  record(name, accepted, accepted ? `${response.status}` : `${response.status}: ${raw.slice(0, 180)}`);
  if (!accepted) throw new Error(`${name} returned ${response.status}`);
  return { status: response.status, data };
}

async function cleanup() {
  const users = await db.query(
    'SELECT id FROM users WHERE email = ANY($1::text[])',
    [Object.values(EMAILS)]
  );
  const ids = users.rows.map(row => row.id);

  await db.query(
    'DELETE FROM gift_cards WHERE recipient_email = ANY($1::text[]) OR purchased_email = ANY($1::text[])',
    [Object.values(EMAILS)]
  );
  if (ids.length) {
    await db.query('DELETE FROM orders WHERE user_id = ANY($1::uuid[])', [ids]);
    await db.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [ids]);
  }
}

async function createUsers() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const created = {};

  for (const [roleName, email] of Object.entries(EMAILS)) {
    const role = roleName === 'buyer' ? 'buyer' : 'farmer';
    const user = await db.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, phone)
       VALUES ($1, $2, $3, 'Tester', $4, '+994501234567')
       RETURNING id`,
      [email, passwordHash, roleName === 'buyer' ? 'Buyer' : 'Farmer', role]
    );
    created[roleName] = user.rows[0].id;

    if (role === 'farmer') {
      await db.query(
        `INSERT INTO farmer_profiles
           (user_id, farm_name, farm_location, farm_description, is_verified)
         VALUES ($1, $2, 'Baku', 'Automated role audit farm', true)`,
        [created[roleName], roleName === 'intruder' ? 'Other Audit Farm' : 'Audit Farm']
      );
    }
  }
  return created;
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
  await createUsers();

  const health = await request('API health', '/health');
  assert(health.data?.status === 'ok', 'Health response is not ok');

  const buyerToken = await login(EMAILS.buyer);
  const farmerToken = await login(EMAILS.farmer);
  const intruderToken = await login(EMAILS.intruder);

  await request('Buyer profile', '/api/auth/me', { token: buyerToken });
  await request('Farmer profile', '/api/farmer/profile', { token: farmerToken });
  await request('Update farmer profile', '/api/farmer/profile', {
    token: farmerToken,
    method: 'PUT',
    body: {
      farm_bio: 'Buyer and seller audit profile',
      certifications: ['audit-certified'],
      phone: '+994501112233',
    },
  });
  const updatedFarmerProfile = await request('Read updated farmer profile', '/api/farmer/profile', {
    token: farmerToken,
  });
  assert(updatedFarmerProfile.data?.phone === '+994501112233', 'Farmer phone update was not saved');

  const categories = await request('Public categories', '/api/categories');
  const categoryId = categories.data?.[0]?.id;
  assert(categoryId, 'No category is available');

  const productOne = await request('Seller creates first product', '/api/products', {
    token: farmerToken,
    method: 'POST',
    expected: [201],
    body: {
      name: `Audit Tomatoes ${Date.now()}`,
      description: 'Fresh test produce used by the automated role audit.',
      price: 5.5,
      stock_quantity: 50,
      unit: 'kg',
      category_id: categoryId,
      is_organic: true,
    },
  });
  const productTwo = await request('Seller creates second product', '/api/products', {
    token: farmerToken,
    method: 'POST',
    expected: [201],
    body: {
      name: `Audit Cucumbers ${Date.now()}`,
      description: 'Second published item used for comparison testing.',
      price: 4.25,
      stock_quantity: 30,
      unit: 'kg',
      category_id: categoryId,
    },
  });
  const productId = productOne.data.id;
  const secondProductId = productTwo.data.id;

  await request('Reject invalid seller product price', '/api/products', {
    token: farmerToken,
    method: 'POST',
    expected: [400],
    body: { name: 'Invalid Audit Product', price: -1, stock_quantity: 1 },
  });
  await request('Public product detail', `/api/products/${productId}`);
  await request('Seller reads own product details', `/api/farmer/products/${productId}`, {
    token: farmerToken,
  });
  await request('Public product listing and filters', '/api/products?page=0&limit=bad&sort=invalid');
  await request('Search products', '/api/search?q=Audit');
  await request('Search suggestions', '/api/search/suggestions?q=Aud');
  await request('Compare products', '/api/comparison/compare', {
    method: 'POST',
    body: { productIds: [productId, secondProductId] },
  });
  await request('Comparison suggestions', `/api/comparison/suggestions?productId=${productId}&limit=3`);

  await request('Seller product list', '/api/farmer/products', { token: farmerToken });
  await request('Seller dashboard', '/api/farmer/dashboard', { token: farmerToken });
  await request('Seller analytics', '/api/farmer/analytics', { token: farmerToken });
  await request('Seller sets inventory', '/api/inventory', {
    token: farmerToken,
    method: 'POST',
    body: { product_id: productId, quantity: 40 },
    expected: [201],
  });
  const inventory = await request('Buyer reads inventory', `/api/inventory/${productId}`);
  assert(Number(inventory.data?.data?.quantity) === 40, 'Inventory did not reflect the seller update');

  await request('Reject malformed cart quantity', '/api/cart/add', {
    token: buyerToken,
    method: 'POST',
    body: { product_id: productId, quantity: 'not-a-number' },
    expected: [400],
  });
  await request('Buyer adds wishlist item', '/api/wishlist/add', {
    token: buyerToken,
    method: 'POST',
    body: { product_id: productId },
  });
  const wishlistCheck = await request('Buyer checks wishlist item', `/api/wishlist/check/${productId}`, {
    token: buyerToken,
  });
  assert(wishlistCheck.data?.inWishlist === true, 'Wishlist check was false');
  await request('Buyer lists wishlist', '/api/wishlist', { token: buyerToken });

  await request('Buyer adds cart item', '/api/cart/add', {
    token: buyerToken,
    method: 'POST',
    body: { product_id: productId, quantity: 2 },
  });
  const cart = await request('Buyer reads cart', '/api/cart', { token: buyerToken });
  assert(Array.isArray(cart.data?.items) && cart.data.items.length === 1, 'Cart item was not returned');
  await request('Buyer updates cart item', `/api/cart/update/${cart.data.items[0].id}`, {
    token: buyerToken,
    method: 'PUT',
    body: { quantity: 3 },
  });

  const order = await request('Buyer creates cash-on-delivery order', '/api/orders/create', {
    token: buyerToken,
    method: 'POST',
    expected: [201],
    body: {
      payment_method: 'cash_on_delivery',
      delivery_type: 'delivery',
      shipping_address: {
        first_name: 'Buyer',
        last_name: 'Tester',
        address: '1 Audit Street',
        city: 'Baku',
        phone: '+994501234567',
      },
    },
  });
  const orderId = order.data.id;

  await request('Buyer lists orders', '/api/orders', { token: buyerToken });
  await request('Buyer reads order details', `/api/orders/${orderId}`, { token: buyerToken });
  await request('Buyer tracks order', `/api/tracking/${order.data.order_number}`, { token: buyerToken });
  await request('Unrelated seller cannot read buyer order', `/api/orders/${orderId}`, {
    token: intruderToken,
    expected: [404],
  });
  await request('Unrelated seller cannot update buyer order', `/api/orders/${orderId}/status`, {
    token: intruderToken,
    method: 'PUT',
    body: { status: 'processing' },
    expected: [404],
  });

  await request('Seller lists received orders', '/api/farmer/orders', { token: farmerToken });
  for (const status of ['processing', 'shipped', 'delivered']) {
    const statusResponse = await request(`Seller moves order to ${status}`, `/api/orders/${orderId}/status`, {
      token: farmerToken,
      method: 'PUT',
      body: { status },
    });
    if (status === 'delivered') {
      assert(statusResponse.data?.payment_status === 'paid', 'Delivered cash order was not marked paid');
    }
  }

  const review = await request('Buyer reviews delivered product', '/api/reviews', {
    token: buyerToken,
    method: 'POST',
    expected: [201],
    body: { product_id: productId, rating: 5, title: 'Audit review', review: 'Fresh and delivered as expected.' },
  });
  assert(review.data?.is_verified_purchase === true, 'Delivered purchase was not marked verified');
  await request('Buyer deletes own review', `/api/reviews/${review.data.id}`, {
    token: buyerToken,
    method: 'DELETE',
  });

  const returnRequest = await request('Buyer requests return', '/api/returns/request', {
    token: buyerToken,
    method: 'POST',
    expected: [201],
    body: {
      orderId,
      reason: 'Automated audit return reason with enough detail.',
      items: [{ productId, quantity: 1 }],
    },
  });
  const returnId = returnRequest.data?.data?.returnId;
  assert(returnId, 'Return request did not provide an id');
  await request('Buyer lists returns', '/api/returns', { token: buyerToken });
  await request('Buyer reads return details', `/api/returns/${returnId}`, { token: buyerToken });

  await request('Buyer adds item for cancellation test', '/api/cart/add', {
    token: buyerToken,
    method: 'POST',
    body: { product_id: secondProductId, quantity: 2 },
  });
  const cancellationOrder = await request('Buyer creates cancellable order', '/api/orders/create', {
    token: buyerToken,
    method: 'POST',
    expected: [201],
    body: {
      payment_method: 'cash_on_delivery',
      delivery_type: 'delivery',
      shipping_address: { address: '2 Audit Street', city: 'Baku' },
    },
  });
  const beforeCancel = await request('Read stock before cancellation', `/api/inventory/${secondProductId}`);
  await request('Buyer cancels pending order', `/api/orders/${cancellationOrder.data.id}/cancel`, {
    token: buyerToken,
    method: 'PUT',
  });
  await request('Reject duplicate order cancellation', `/api/orders/${cancellationOrder.data.id}/cancel`, {
    token: buyerToken,
    method: 'PUT',
    expected: [404],
  });
  const afterCancel = await request('Read restored stock after cancellation', `/api/inventory/${secondProductId}`);
  assert(
    Number(afterCancel.data?.data?.quantity) === Number(beforeCancel.data?.data?.quantity) + 2,
    'Cancelling did not restore the exact stock quantity'
  );

  await request('Buyer subscribes to back-in-stock', '/api/notifications/back-in-stock/subscribe', {
    token: buyerToken,
    method: 'POST',
    body: { product_id: productId },
  });
  await request('Buyer checks back-in-stock subscription', `/api/notifications/back-in-stock/check/${productId}`, {
    token: buyerToken,
  });
  await request('Buyer lists back-in-stock subscriptions', '/api/notifications/back-in-stock/subscriptions', {
    token: buyerToken,
  });
  await request('Buyer unsubscribes from back-in-stock', `/api/notifications/back-in-stock/unsubscribe/${productId}`, {
    token: buyerToken,
    method: 'DELETE',
  });

  await request('Buyer saves preferences', '/api/preferences', {
    token: buyerToken,
    method: 'PUT',
    body: { language: 'az', notifications_email: true, notifications_push: false, newsletter: false },
  });
  await request('Buyer reads preferences', '/api/preferences', { token: buyerToken });

  const plans = await request('Public subscription plans', '/api/subscriptions/plans');
  if (plans.data?.[0]?.id) {
    const subscription = await request('Buyer creates subscription', '/api/subscriptions/create', {
      token: buyerToken,
      method: 'POST',
      expected: [201],
      body: { plan_id: plans.data[0].id, delivery_address: { address: '1 Audit Street', city: 'Baku' } },
    });
    await request('Buyer pauses subscription', `/api/subscriptions/${subscription.data.id}/pause`, {
      token: buyerToken,
      method: 'PUT',
    });
    await request('Buyer resumes subscription', `/api/subscriptions/${subscription.data.id}/resume`, {
      token: buyerToken,
      method: 'PUT',
    });
    await request('Buyer cancels subscription', `/api/subscriptions/${subscription.data.id}/cancel`, {
      token: buyerToken,
      method: 'PUT',
    });
  } else {
    record('Subscription lifecycle', true, 'skipped: no active plans');
  }

  const preorder = await request('Buyer creates pre-order', '/api/pre-orders', {
    token: buyerToken,
    method: 'POST',
    expected: [201],
    body: { productId: secondProductId, quantity: 1 },
  });
  await request('Buyer lists pre-orders', '/api/pre-orders', { token: buyerToken });
  await request('Buyer cancels pre-order', `/api/pre-orders/${preorder.data?.data?.id}`, {
    token: buyerToken,
    method: 'DELETE',
    body: { reason: 'Audit cleanup' },
  });

  const pickupLocations = await request('Public pickup locations', '/api/pickup/locations');
  if (pickupLocations.data?.[0]?.id) {
    await request('Buyer adds pickup cart item', '/api/cart/add', {
      token: buyerToken,
      method: 'POST',
      body: { product_id: productId, quantity: 1 },
    });
    const pickupOrder = await request('Buyer creates pickup order', '/api/orders/create', {
      token: buyerToken,
      method: 'POST',
      expected: [201],
      body: {
        payment_method: 'cash_on_delivery',
        delivery_type: 'pickup',
        pickup_location_id: pickupLocations.data[0].id,
      },
    });
    await request('Buyer reads pickup details', `/api/pickup/order/${pickupOrder.data.id}`, {
      token: buyerToken,
    });
  } else {
    record('Pickup order lifecycle', true, 'skipped: no active pickup locations');
  }

  const stripeConfig = await request('Public Stripe configuration is safe', '/api/payments/config');
  assert(!Object.hasOwn(stripeConfig.data, 'secretKey'), 'Stripe secret key was exposed');
  assert(!Object.hasOwn(stripeConfig.data, 'webhookSecret'), 'Stripe webhook secret was exposed');
  if (!stripeConfig.data.enabled) {
    await request('Card payment disabled without a real key', '/api/payments/create-intent', {
      token: buyerToken,
      method: 'POST',
      body: { order_id: orderId },
      expected: [503],
    });
  } else {
    record('Card payment configuration', true, `enabled in ${stripeConfig.data.mode} mode`);
  }
  await request('Buyer removes wishlist item', `/api/wishlist/remove/${productId}`, {
    token: buyerToken,
    method: 'DELETE',
  });
  await request('Seller updates product', `/api/products/${productId}`, {
    token: farmerToken,
    method: 'PUT',
    body: { description: 'Updated successfully by seller role audit.' },
  });
  await request('Seller archives product', `/api/products/${secondProductId}`, {
    token: farmerToken,
    method: 'DELETE',
  });
  await request('Archived product is hidden publicly', `/api/products/${secondProductId}`, {
    expected: [404],
  });
  await request('Seller can still read archived product', `/api/farmer/products/${secondProductId}`, {
    token: farmerToken,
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
    } catch (cleanupError) {
      failed = true;
      console.error(`CLEANUP FAILED: ${cleanupError.message}`);
    }
    await db.pool.end();
  }

  const passed = results.filter(result => result.ok).length;
  const failures = results.filter(result => !result.ok);
  console.log(`SUMMARY ${passed}/${results.length} checks passed`);
  if (failures.length) {
    console.log(`FAILED CHECKS: ${failures.map(item => item.name).join(', ')}`);
  }
  process.exitCode = failed || failures.length ? 1 : 0;
})();
