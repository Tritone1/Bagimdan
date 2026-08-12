require('../backend/node_modules/dotenv').config({
  path: require('path').join(__dirname, '../backend/.env'),
});

const bcrypt = require('../backend/node_modules/bcryptjs');
const db = require('../backend/config/database');
const demo = require('./demo-data');

const DAY_MS = 24 * 60 * 60 * 1000;

function timestampDaysAgo(days = 0) {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

function dateDaysFromNow(days) {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
}

async function cleanDemoData(client) {
  await client.query("DELETE FROM users WHERE email LIKE 'demo.%@bagimdan.az'");
  console.log('Removed interview demo users and their related records.');
}

async function upsertUsers(client, passwordHash) {
  const ids = {};

  for (const user of demo.users) {
    const { rows } = await client.query(
      `INSERT INTO users
         (email, password_hash, first_name, last_name, phone, role, is_active, email_verified_at)
       VALUES ($1,$2,$3,$4,$5,$6,true,NOW())
       ON CONFLICT (email) DO UPDATE SET
         password_hash=EXCLUDED.password_hash,
         first_name=EXCLUDED.first_name,
         last_name=EXCLUDED.last_name,
         phone=EXCLUDED.phone,
         role=EXCLUDED.role,
         is_active=true,
         email_verified_at=NOW(),
         updated_at=NOW()
       RETURNING id`,
      [user.email, passwordHash, user.firstName, user.lastName, user.phone, user.role]
    );
    ids[user.key] = rows[0].id;
  }

  return ids;
}

async function upsertFarms(client, userIds) {
  for (const farm of demo.farms) {
    await client.query(
      `INSERT INTO farmer_profiles
         (user_id, farm_name, farm_location, farm_description, farm_bio, profile_image,
          certifications, opening_hours, social_media, is_verified, verified_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10,
               CASE WHEN $10 THEN NOW() ELSE NULL END)
       ON CONFLICT (user_id) DO UPDATE SET
         farm_name=EXCLUDED.farm_name,
         farm_location=EXCLUDED.farm_location,
         farm_description=EXCLUDED.farm_description,
         farm_bio=EXCLUDED.farm_bio,
         profile_image=EXCLUDED.profile_image,
         certifications=EXCLUDED.certifications,
         opening_hours=EXCLUDED.opening_hours,
         social_media=EXCLUDED.social_media,
         is_verified=EXCLUDED.is_verified,
         verified_at=EXCLUDED.verified_at,
         updated_at=NOW()`,
      [
        userIds[farm.userKey],
        farm.name,
        farm.location,
        farm.description,
        farm.bio,
        '/images/local-farmer.svg',
        JSON.stringify(farm.certifications),
        JSON.stringify({ mon_fri: '08:00-18:00', saturday: '09:00-15:00' }),
        JSON.stringify({ instagram: '@bagimdan_demo' }),
        farm.verified,
      ]
    );
  }
}

async function getCategoryIds(client) {
  const requiredSlugs = [...new Set([
    ...demo.products.map(product => product.category),
    ...demo.buyRequests.map(request => request.category),
  ])];
  const { rows } = await client.query(
    'SELECT id, slug FROM categories WHERE slug = ANY($1::text[])',
    [requiredSlugs]
  );
  const categoryIds = Object.fromEntries(rows.map(row => [row.slug, row.id]));
  const missing = requiredSlugs.filter(slug => !categoryIds[slug]);
  if (missing.length) {
    throw new Error(`Missing categories: ${missing.join(', ')}. Run database migrations first.`);
  }
  return categoryIds;
}

async function upsertSellListings(client, userIds, categoryIds) {
  const ids = {};

  for (const product of demo.products) {
    const { rows } = await client.query(
      `INSERT INTO products
         (farmer_id, buyer_id, listing_type, category_id, name, name_az, name_ru, slug,
          description, price, stock_quantity, unit, sale_mode, image_url, is_organic,
          is_seasonal, is_featured, harvest_date, available_from, available_until,
          status, created_at, updated_at)
       VALUES ($1,NULL,'SELL',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$20)
       ON CONFLICT (slug) DO UPDATE SET
         farmer_id=EXCLUDED.farmer_id,
         buyer_id=NULL,
         listing_type='SELL',
         category_id=EXCLUDED.category_id,
         name=EXCLUDED.name,
         name_az=EXCLUDED.name_az,
         name_ru=EXCLUDED.name_ru,
         description=EXCLUDED.description,
         price=EXCLUDED.price,
         stock_quantity=EXCLUDED.stock_quantity,
         unit=EXCLUDED.unit,
         sale_mode=EXCLUDED.sale_mode,
         image_url=EXCLUDED.image_url,
         is_organic=EXCLUDED.is_organic,
         is_seasonal=EXCLUDED.is_seasonal,
         is_featured=EXCLUDED.is_featured,
         harvest_date=EXCLUDED.harvest_date,
         available_from=EXCLUDED.available_from,
         available_until=EXCLUDED.available_until,
         status=EXCLUDED.status,
         created_at=EXCLUDED.created_at,
         updated_at=NOW()
       RETURNING id`,
      [
        userIds[product.farmerKey],
        categoryIds[product.category],
        product.name,
        product.nameAz,
        product.nameRu,
        product.slug,
        product.description,
        product.price,
        product.stock,
        product.unit,
        product.saleMode,
        product.image,
        product.organic,
        product.seasonal,
        product.featured,
        dateDaysFromNow(-Math.max(product.createdDaysAgo, 1)),
        dateDaysFromNow(-product.createdDaysAgo),
        dateDaysFromNow(45),
        product.status || 'published',
        timestampDaysAgo(product.createdDaysAgo),
      ]
    );
    ids[product.key] = rows[0].id;
  }

  return ids;
}

async function upsertBuyRequests(client, userIds, categoryIds, productIds) {
  for (const request of demo.buyRequests) {
    const { rows } = await client.query(
      `INSERT INTO products
         (farmer_id, buyer_id, listing_type, category_id, name, name_az, name_ru, slug,
          description, price, stock_quantity, unit, sale_mode, is_organic, is_seasonal,
          is_featured, available_until, status, created_at, updated_at)
       VALUES (NULL,$1,'BUY',$2,$3,$4,$5,$6,$7,$8,$9,$10,'RETAIL',false,false,false,$11,'published',$12,$12)
       ON CONFLICT (slug) DO UPDATE SET
         farmer_id=NULL,
         buyer_id=EXCLUDED.buyer_id,
         listing_type='BUY',
         category_id=EXCLUDED.category_id,
         name=EXCLUDED.name,
         name_az=EXCLUDED.name_az,
         name_ru=EXCLUDED.name_ru,
         description=EXCLUDED.description,
         price=EXCLUDED.price,
         stock_quantity=EXCLUDED.stock_quantity,
         unit=EXCLUDED.unit,
         available_until=EXCLUDED.available_until,
         status='published',
         created_at=EXCLUDED.created_at,
         updated_at=NOW()
       RETURNING id`,
      [
        userIds[request.buyerKey],
        categoryIds[request.category],
        request.name,
        request.nameAz,
        request.nameRu,
        request.slug,
        request.description,
        request.price,
        request.quantity,
        request.unit,
        dateDaysFromNow(30),
        timestampDaysAgo(request.createdDaysAgo),
      ]
    );
    productIds[request.key] = rows[0].id;
  }
}

async function upsertReviewsAndResponses(client, userIds, productIds) {
  for (const review of demo.reviews) {
    await client.query(
      `INSERT INTO product_reviews
         (product_id, user_id, rating, title, review, is_verified_purchase, is_approved)
       VALUES ($1,$2,$3,$4,$5,true,true)
       ON CONFLICT (product_id, user_id) DO UPDATE SET
         rating=EXCLUDED.rating,
         title=EXCLUDED.title,
         review=EXCLUDED.review,
         is_verified_purchase=true,
         is_approved=true,
         updated_at=NOW()`,
      [productIds[review.productKey], userIds[review.buyerKey], review.rating, review.title, review.review]
    );
  }

  for (const response of demo.responses) {
    await client.query(
      `INSERT INTO buy_request_responses
         (buy_request_id, seller_id, product_id, quote_price, message, status)
       VALUES ($1,$2,$3,$4,$5,'active')
       ON CONFLICT (buy_request_id, seller_id) DO UPDATE SET
         product_id=EXCLUDED.product_id,
         quote_price=EXCLUDED.quote_price,
         message=EXCLUDED.message,
         status='active',
         updated_at=NOW()`,
      [
        productIds[response.requestKey],
        userIds[response.sellerKey],
        productIds[response.productKey],
        response.quotePrice,
        response.message,
      ]
    );
  }
}

async function upsertSupportingData(client, userIds, productIds) {
  for (const productKey of ['mountainHoney', 'tomatoes', 'apples']) {
    await client.query(
      `INSERT INTO wishlist_items (user_id, product_id)
       VALUES ($1,$2) ON CONFLICT (user_id, product_id) DO NOTHING`,
      [userIds.buyer, productIds[productKey]]
    );
  }

  await client.query(
    `INSERT INTO notifications (user_id, type, title, message, data, is_read)
     SELECT $1, 'buy_request_response', 'New seller response',
            'A verified seller responded to your tomato request.',
            jsonb_build_object('requestId', $2::text), false
     WHERE NOT EXISTS (
       SELECT 1 FROM notifications
       WHERE user_id=$1 AND type='buy_request_response' AND data->>'requestId'=$2::text
     )`,
    [userIds.buyer, productIds.restaurantTomatoes]
  );

  const chatHistory = [
    ['Show me organic vegetables under 10 AZN', 'I found organic tomatoes and cucumbers within your budget.'],
    ['I need wholesale dairy for my cafe', 'The catalogue includes wholesale cheese and milk suitable for a cafe order.'],
  ];
  for (const [userMessage, aiResponse] of chatHistory) {
    await client.query(
      `INSERT INTO ai_chat_history (user_id, user_message, ai_response)
       SELECT $1,$2,$3
       WHERE NOT EXISTS (
         SELECT 1 FROM ai_chat_history WHERE user_id=$1 AND user_message=$2
       )`,
      [userIds.buyer, userMessage, aiResponse]
    );
  }
}

async function seedDemoData() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed production. Set ALLOW_DEMO_SEED=true for the interview environment.');
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    if (process.argv.includes('--clean')) {
      await cleanDemoData(client);
      await client.query('COMMIT');
      return;
    }

    console.log('Seeding interview demo data...');
    const password = process.env.DEMO_ACCOUNT_PASSWORD || demo.DEMO_PASSWORD;
    const passwordHash = await bcrypt.hash(password, 12);
    const userIds = await upsertUsers(client, passwordHash);
    await upsertFarms(client, userIds);
    const categoryIds = await getCategoryIds(client);
    const productIds = await upsertSellListings(client, userIds, categoryIds);
    await upsertBuyRequests(client, userIds, categoryIds, productIds);
    await upsertReviewsAndResponses(client, userIds, productIds);
    await upsertSupportingData(client, userIds, productIds);

    await client.query('COMMIT');
    console.log(`Demo seed complete: ${demo.users.length} users, ${demo.farms.length} farms, ${demo.products.length} sell listings, and ${demo.buyRequests.length} buy requests.`);
    console.log(`Buyer login: ${demo.users.find(user => user.key === 'buyer').email}`);
    console.log(`Seller login: ${demo.users.find(user => user.key === 'shamakhi').email}`);
    console.log(`Admin login: ${demo.users.find(user => user.key === 'admin').email}`);
    console.log(`Password: ${password}`);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await db.pool.end();
  }
}

seedDemoData().catch(error => {
  console.error(`Demo seed failed: ${error.message}`);
  process.exitCode = 1;
});
