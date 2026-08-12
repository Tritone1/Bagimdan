const assert = require('assert');
const fs = require('fs');
const path = require('path');
const demo = require('../../database/demo-data');

const published = demo.products.filter(product => (product.status || 'published') === 'published');

function hasProduct(predicate, message) {
  assert(published.some(predicate), message);
}

assert.strictEqual(new Set(demo.users.map(user => user.email)).size, demo.users.length, 'Demo user emails must be unique');
assert.strictEqual(new Set(demo.products.map(product => product.slug)).size, demo.products.length, 'Demo product slugs must be unique');
assert.strictEqual(new Set(demo.products.map(product => product.key)).size, demo.products.length, 'Demo product keys must be unique');

const legacyCleanupMigration = fs.readFileSync(
  path.join(__dirname, '../../database/migrations/009_remove_demo_data.sql'),
  'utf8'
);
assert(
  !/slug\s+LIKE\s+'demo-%'/iu.test(legacyCleanupMigration),
  'The legacy cleanup migration must not delete the opt-in interview dataset on every deploy'
);

for (const product of demo.products) {
  assert(product.name && product.nameAz && product.nameRu, `${product.key} needs all three localized names`);
  assert(['RETAIL', 'WHOLESALE', 'BOTH'].includes(product.saleMode), `${product.key} has an invalid sale mode`);
  assert(product.price >= 0, `${product.key} has an invalid price`);
  assert(product.stock >= 0, `${product.key} has invalid stock`);
}

hasProduct(
  product => product.category === 'vegetables' && product.organic && product.price <= 10,
  'AI suggestion "organic vegetables under 10" has no matching listing'
);
hasProduct(
  product => product.category === 'dairy' && ['WHOLESALE', 'BOTH'].includes(product.saleMode),
  'AI suggestion "wholesale dairy" has no matching listing'
);
hasProduct(product => product.seasonal, 'AI suggestion for seasonal products has no matching listing');
hasProduct(product => product.category === 'honey', 'AI suggestion for fresh honey has no matching listing');
hasProduct(product => product.createdDaysAgo === 0, 'AI suggestion for newest products has no current listing');

for (const review of demo.reviews) {
  assert(demo.products.some(product => product.key === review.productKey), `Review references unknown product ${review.productKey}`);
  assert(demo.users.some(user => user.key === review.buyerKey), `Review references unknown buyer ${review.buyerKey}`);
}

for (const response of demo.responses) {
  assert(demo.buyRequests.some(request => request.key === response.requestKey), `Response references unknown request ${response.requestKey}`);
  assert(demo.products.some(product => product.key === response.productKey), `Response references unknown product ${response.productKey}`);
}

console.log(`Demo data audit passed: ${published.length} published products cover every AI chat suggestion.`);
