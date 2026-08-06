const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, optionalAuthenticate, requireFarmer } = require('../middleware/auth');
const { moderateProduct } = require('../services/productModeration');

// GET /api/products — list with filters & pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1, limit = 20, category, farmer_id, search,
      min_price, max_price, is_organic, is_seasonal, type, sale_mode,
      sort = 'created_at', order = 'DESC'
    } = req.query;

    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit = Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 50)
      : 20;
    const offset = (safePage - 1) * safeLimit;
    const allowedSort = ['price', 'created_at', 'name', 'rating'];
    const sortColumn = allowedSort.includes(sort) ? sort : 'created_at';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    let conditions = ["p.status = 'published'"];
    const params = [];
    let paramIdx = 1;

    if (type && !['buy', 'sell'].includes(String(type).toLowerCase())) {
      return res.status(400).json({ error: 'type must be buy or sell' });
    }
    if (type) {
      conditions.push(`p.listing_type = $${paramIdx++}::listing_type`);
      params.push(String(type).toUpperCase());
    }

    if (sale_mode) {
      const normalizedSaleMode = String(sale_mode).toUpperCase();
      if (!['RETAIL', 'WHOLESALE', 'BOTH'].includes(normalizedSaleMode)) {
        return res.status(400).json({ error: 'sale_mode must be retail, wholesale, or both' });
      }
      if (normalizedSaleMode === 'BOTH') {
        conditions.push(`p.sale_mode = $${paramIdx++}`);
        params.push('BOTH');
      } else {
        conditions.push(`p.sale_mode IN ($${paramIdx++}, 'BOTH')`);
        params.push(normalizedSaleMode);
      }
    }

    if (category) {
      conditions.push(`c.slug = $${paramIdx++}`);
      params.push(category);
    }
    if (farmer_id) {
      conditions.push(`p.farmer_id = $${paramIdx++}`);
      params.push(farmer_id);
    }
    if (search) {
      conditions.push(`(p.name ILIKE $${paramIdx} OR p.description ILIKE $${paramIdx})`);
      params.push(`%${search}%`);
      paramIdx++;
    }
    if (min_price) {
      if (!Number.isFinite(Number(min_price))) {
        return res.status(400).json({ error: 'min_price must be a number' });
      }
      conditions.push(`p.price >= $${paramIdx++}`);
      params.push(Number(min_price));
    }
    if (max_price) {
      if (!Number.isFinite(Number(max_price))) {
        return res.status(400).json({ error: 'max_price must be a number' });
      }
      conditions.push(`p.price <= $${paramIdx++}`);
      params.push(Number(max_price));
    }
    if (is_organic === 'true') {
      conditions.push('p.is_organic = true');
    }
    if (is_seasonal === 'true') {
      conditions.push('p.is_seasonal = true');
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const countResult = await db.query(
      `SELECT COUNT(*) FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${where}`,
      params
    );

    params.push(safeLimit, offset);
    const { rows } = await db.query(
      `SELECT p.*, c.name as category_name, c.name_az as category_name_az,
              c.name_ru as category_name_ru, c.slug as category_slug,
              fp.farm_name, fp.farm_location, fp.is_verified as farm_verified,
              u.first_name || ' ' || u.last_name as farmer_name,
              buyer.first_name || ' ' || buyer.last_name as buyer_name,
              (SELECT COUNT(*) FROM buy_request_responses brr WHERE brr.buy_request_id=p.id) as response_count,
              COALESCE(AVG(r.rating), 0) as avg_rating,
              COUNT(DISTINCT r.id) as review_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN users u ON u.id = p.farmer_id
       LEFT JOIN users buyer ON buyer.id = p.buyer_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       ${where}
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name, fp.farm_location, fp.is_verified, u.first_name, u.last_name, buyer.first_name, buyer.last_name
       ORDER BY p.${sortColumn} ${sortOrder}
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      params
    );

    res.json({
      products: rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: safePage,
        limit: safeLimit,
        pages: Math.ceil(countResult.rows[0].count / safeLimit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/featured
router.get('/featured', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, c.name as category_name, c.name_az as category_name_az,
              c.name_ru as category_name_ru, c.slug as category_slug, fp.farm_name,
              COALESCE(AVG(r.rating), 0) as avg_rating, COUNT(DISTINCT r.id) as review_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       WHERE p.status = 'published' AND p.listing_type = 'SELL' AND p.is_featured = true
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name
       ORDER BY p.created_at DESC LIMIT 12`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch featured products' });
  }
});

// POST /api/products/buy-request — create a buyer-owned request
router.post('/buy-request', authenticate, async (req, res) => {
  const { name, description, category_id, price, stock_quantity, unit, available_until } = req.body;
  const parsedPrice = price === undefined || price === '' || price === null ? null : Number(price);
  const parsedQuantity = stock_quantity === undefined || stock_quantity === ''
    ? 0
    : Number(stock_quantity);

  if (!name?.trim() || name.trim().length > 300) {
    return res.status(400).json({ error: 'A request title is required (maximum 300 characters)' });
  }
  if (!description?.trim() || description.trim().length < 10) {
    return res.status(400).json({ error: 'Describe what you need in at least 10 characters' });
  }
  if (!category_id) {
    return res.status(400).json({ error: 'Choose an agricultural product category' });
  }
  if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
    return res.status(400).json({ error: 'Target price must be a positive number' });
  }
  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
    return res.status(400).json({ error: 'Requested quantity must be a non-negative whole number' });
  }
  if (available_until && Number.isNaN(Date.parse(available_until))) {
    return res.status(400).json({ error: 'Needed-by date must be valid' });
  }

  try {
    const category = await db.query(
      'SELECT id FROM categories WHERE id=$1 AND is_active=true',
      [category_id]
    );
    if (!category.rows[0]) {
      return res.status(400).json({ error: 'Choose a valid agricultural product category' });
    }

    const slugBase = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'buy-request';
    const slug = `${slugBase}-${Date.now()}`;
    const { rows } = await db.query(
      `INSERT INTO products
         (buyer_id, listing_type, name, slug, description, price, stock_quantity,
          unit, category_id, available_until, status)
       VALUES ($1,'BUY',$2,$3,$4,$5,$6,$7,$8,$9,'published')
       RETURNING *`,
      [
        req.user.id, name.trim(), slug, description.trim(), parsedPrice,
        parsedQuantity, unit || 'kg', category_id, available_until || null,
      ]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create buy request' });
  }
});

// GET /api/products/buy-requests/my-responses — seller response history
router.get('/buy-requests/my-responses', authenticate, requireFarmer, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT brr.*, request.name AS request_name, request.description AS request_description,
              request.price AS target_price, request.unit, request.stock_quantity,
              request.status AS request_status, request.available_until,
              buyer.first_name || ' ' || buyer.last_name AS buyer_name,
              matched.name AS matched_product_name
       FROM buy_request_responses brr
       JOIN products request ON request.id=brr.buy_request_id AND request.listing_type='BUY'
       JOIN users buyer ON buyer.id=request.buyer_id
       LEFT JOIN products matched ON matched.id=brr.product_id
       WHERE brr.seller_id=$1
       ORDER BY brr.created_at DESC`,
      [req.user.id]
    );
    return res.json({ responses: rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch responses' });
  }
});

// GET /api/products/:id
router.get('/:id', optionalAuthenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, c.name as category_name, c.name_az as category_name_az,
              c.name_ru as category_name_ru, c.slug as category_slug,
              fp.farm_name, fp.farm_location, fp.farm_description, fp.is_verified,
              fp.profile_image as farm_image, fp.certifications, fp.opening_hours, fp.social_media,
              u.id as farmer_user_id, u.first_name || ' ' || u.last_name as farmer_name,
              u.email as contact_email, u.phone as contact_phone,
              buyer.id as buyer_user_id,
              buyer.first_name || ' ' || buyer.last_name as buyer_name,
              (SELECT COUNT(*) FROM buy_request_responses brr WHERE brr.buy_request_id=p.id) as response_count,
              COALESCE(AVG(r.rating), 0) as avg_rating, COUNT(DISTINCT r.id) as review_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN users u ON u.id = p.farmer_id
       LEFT JOIN users buyer ON buyer.id = p.buyer_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       WHERE p.id = $1 AND p.status = 'published'
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name, fp.farm_location, fp.farm_description,
                fp.is_verified, fp.profile_image, fp.certifications, fp.opening_hours, fp.social_media,
                u.id, u.first_name, u.last_name, u.email, u.phone,
                buyer.id, buyer.first_name, buyer.last_name`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Product not found' });

    // Fetch product images
    const images = await db.query(
      'SELECT * FROM product_images WHERE product_id=$1 ORDER BY is_primary DESC, sort_order ASC',
      [req.params.id]
    );
    rows[0].images = images.rows;

    if (rows[0].listing_type === 'BUY' && req.user?.id === rows[0].buyer_id) {
      const responses = await db.query(
        `SELECT brr.*, seller.first_name || ' ' || seller.last_name AS seller_name,
                seller.email AS seller_email, seller.phone AS seller_phone,
                fp.farm_name, fp.farm_location, fp.is_verified AS seller_verified,
                matched.name AS matched_product_name, matched.image_url AS matched_product_image
         FROM buy_request_responses brr
         JOIN users seller ON seller.id=brr.seller_id
         LEFT JOIN farmer_profiles fp ON fp.user_id=brr.seller_id
         LEFT JOIN products matched ON matched.id=brr.product_id
         WHERE brr.buy_request_id=$1 AND brr.status <> 'withdrawn'
         ORDER BY brr.created_at DESC`,
        [req.params.id]
      );
      rows[0].responses = responses.rows;
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/products/:id/respond — one active quote per seller and request
router.post('/:id/respond', authenticate, requireFarmer, async (req, res) => {
  const { message, quote_price, product_id } = req.body;
  const parsedQuote = quote_price === undefined || quote_price === '' || quote_price === null
    ? null
    : Number(quote_price);

  if (!message?.trim() || message.trim().length < 10) {
    return res.status(400).json({ error: 'Write a response of at least 10 characters' });
  }
  if (parsedQuote !== null && (!Number.isFinite(parsedQuote) || parsedQuote <= 0)) {
    return res.status(400).json({ error: 'Quote price must be a positive number' });
  }

  try {
    const request = await db.query(
      `SELECT id, buyer_id FROM products
       WHERE id=$1 AND listing_type='BUY' AND status='published'`,
      [req.params.id]
    );
    if (!request.rows[0]) return res.status(404).json({ error: 'Buy request not found' });
    if (request.rows[0].buyer_id === req.user.id) {
      return res.status(400).json({ error: 'You cannot respond to your own buy request' });
    }

    if (product_id) {
      const matchedProduct = await db.query(
        `SELECT id FROM products
         WHERE id=$1 AND farmer_id=$2 AND listing_type='SELL' AND status='published'`,
        [product_id, req.user.id]
      );
      if (!matchedProduct.rows[0]) {
        return res.status(400).json({ error: 'Choose one of your published sell listings' });
      }
    }

    const { rows } = await db.query(
      `INSERT INTO buy_request_responses
         (buy_request_id, seller_id, product_id, quote_price, message)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (buy_request_id, seller_id) DO UPDATE SET
         product_id=EXCLUDED.product_id,
         quote_price=EXCLUDED.quote_price,
         message=EXCLUDED.message,
         status='active',
         updated_at=NOW()
       RETURNING *`,
      [req.params.id, req.user.id, product_id || null, parsedQuote, message.trim()]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to respond to buy request' });
  }
});

// POST /api/products — create (farmer only)
router.post('/', authenticate, requireFarmer, async (req, res) => {
  const {
    name, description, price, sku, stock_quantity,
    unit, sale_mode, category_id, is_organic, is_seasonal, harvest_date, expiry_date,
    available_from, available_until, weight, is_featured,
  } = req.body;

  const parsedPrice = Number(price);
  const parsedSalePrice = null;
  const parsedStock = stock_quantity === undefined || stock_quantity === ''
    ? 0
    : Number(stock_quantity);
  const normalizedSaleMode = String(sale_mode || 'RETAIL').toUpperCase();
  if (!name?.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return res.status(400).json({ error: 'A product name and a positive price are required' });
  }
  if (!description?.trim() || description.trim().length < 10) {
    return res.status(400).json({ error: 'Describe the agricultural product in at least 10 characters' });
  }
  if (!category_id) {
    return res.status(400).json({ error: 'Choose an agricultural product category' });
  }
  if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    return res.status(400).json({ error: 'Stock quantity must be a non-negative whole number' });
  }
  if (!['RETAIL', 'WHOLESALE', 'BOTH'].includes(normalizedSaleMode)) {
    return res.status(400).json({ error: 'Sale mode must be retail, wholesale, or both' });
  }

  try {
    const category = await db.query(
      'SELECT id FROM categories WHERE id=$1 AND is_active=true',
      [category_id]
    );
    if (!category.rows[0]) {
      return res.status(400).json({ error: 'Choose a valid agricultural product category' });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now();
    const { rows } = await db.query(
      `INSERT INTO products
         (farmer_id, name, slug, description, price, sale_price, sku, stock_quantity,
          unit, sale_mode, category_id, is_organic, is_seasonal, harvest_date, expiry_date,
          available_from, available_until, weight, is_featured, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,'pending_review')
       RETURNING *`,
      [
        req.user.id, name.trim(), slug, description, parsedPrice, parsedSalePrice, sku || null,
        parsedStock, unit || 'kg', normalizedSaleMode, category_id || null,
        is_organic || false, is_seasonal || false,
        harvest_date || null, expiry_date || null,
        available_from || null, available_until || null,
        weight || null, req.user.role === 'admin' ? Boolean(is_featured) : false,
      ]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/products/:id — update (owner farmer or admin)
router.put('/:id', authenticate, requireFarmer, async (req, res) => {
  try {
    const { rows: existing } = await db.query(
      'SELECT farmer_id, price, status, image_url FROM products WHERE id=$1',
      [req.params.id]
    );
    if (!existing[0]) return res.status(404).json({ error: 'Product not found' });
    if (req.user.role !== 'admin' && existing[0].farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your product' });
    }

    const {
      name, description, price, sku, stock_quantity,
      unit, sale_mode, category_id, is_organic, is_seasonal, harvest_date, expiry_date,
      available_from, available_until, weight, is_featured, status,
    } = req.body;

    const parsedPrice = price === undefined ? undefined : Number(price);
    const parsedSalePrice = null;
    const salePriceProvided = true;
    const parsedStock = stock_quantity === undefined ? undefined : Number(stock_quantity);
    const normalizedSaleMode = sale_mode === undefined
      ? undefined
      : String(sale_mode).toUpperCase();
    if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }
    if (parsedStock !== undefined && (!Number.isInteger(parsedStock) || parsedStock < 0)) {
      return res.status(400).json({ error: 'Stock quantity must be a non-negative whole number' });
    }
    if (normalizedSaleMode !== undefined && !['RETAIL', 'WHOLESALE', 'BOTH'].includes(normalizedSaleMode)) {
      return res.status(400).json({ error: 'Sale mode must be retail, wholesale, or both' });
    }
    if (
      status !== undefined &&
      !['draft', 'pending_review', 'published', 'rejected', 'archived'].includes(status)
    ) {
      return res.status(400).json({ error: 'Invalid product status' });
    }
    if (category_id) {
      const category = await db.query(
        'SELECT id FROM categories WHERE id=$1 AND is_active=true',
        [category_id]
      );
      if (!category.rows[0]) {
        return res.status(400).json({ error: 'Choose a valid agricultural product category' });
      }
    }

    const moderationRelevantEdit = ['name', 'description', 'category_id']
      .some((key) => Object.prototype.hasOwnProperty.call(req.body, key));
    let effectiveStatus = status;
    if (req.user.role !== 'admin') {
      if (status === 'draft' || status === 'archived') {
        effectiveStatus = status;
      } else if (moderationRelevantEdit || status === 'published' || status === 'rejected') {
        effectiveStatus = 'pending_review';
      } else if (status === 'pending_review') {
        effectiveStatus = 'pending_review';
      }
    }

    const { rows } = await db.query(
      `UPDATE products SET
         name=COALESCE($1,name), description=COALESCE($2,description),
         price=COALESCE($3,price), sale_price=CASE WHEN $19 THEN $4 ELSE sale_price END, sku=COALESCE($5,sku),
         stock_quantity=COALESCE($6,stock_quantity), unit=COALESCE($7,unit), sale_mode=COALESCE($20,sale_mode),
         category_id=COALESCE($8,category_id), is_organic=COALESCE($9,is_organic),
         is_seasonal=COALESCE($10,is_seasonal), harvest_date=$11, expiry_date=$12,
         available_from=$13, available_until=$14, weight=COALESCE($15,weight),
         is_featured=COALESCE($16,is_featured), status=COALESCE($17,status),
         updated_at=NOW()
       WHERE id=$18 RETURNING *`,
      [name, description, parsedPrice, parsedSalePrice, sku, parsedStock, unit, category_id,
       is_organic, is_seasonal, harvest_date, expiry_date, available_from, available_until,
       weight, req.user.role === 'admin' ? is_featured : null, effectiveStatus, req.params.id,
       salePriceProvided, normalizedSaleMode]
    );
    let moderation = null;
    if (
      req.user.role !== 'admin' &&
      effectiveStatus === 'pending_review' &&
      rows[0].image_url
    ) {
      moderation = await moderateProduct(rows[0].id);
      rows[0].status = moderation.status;
    }
    res.json({ ...rows[0], moderation });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/products/:id
router.delete('/:id', authenticate, requireFarmer, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT farmer_id FROM products WHERE id=$1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Product not found' });
    if (req.user.role !== 'admin' && rows[0].farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your product' });
    }
    await db.query("UPDATE products SET status='archived' WHERE id=$1", [req.params.id]);
    res.json({ message: 'Product archived successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
