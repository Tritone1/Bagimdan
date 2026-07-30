const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, requireFarmer, requireAdmin } = require('../middleware/auth');
const { moderateProduct } = require('../services/productModeration');

// GET /api/products — list with filters & pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1, limit = 20, category, farmer_id, search,
      min_price, max_price, is_organic, is_seasonal, sort = 'created_at', order = 'DESC'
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
              COALESCE(AVG(r.rating), 0) as avg_rating,
              COUNT(DISTINCT r.id) as review_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN users u ON u.id = p.farmer_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       ${where}
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name, fp.farm_location, fp.is_verified, u.first_name, u.last_name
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
       WHERE p.status = 'published' AND p.is_featured = true
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name
       ORDER BY p.created_at DESC LIMIT 12`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch featured products' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, c.name as category_name, c.name_az as category_name_az,
              c.name_ru as category_name_ru, c.slug as category_slug,
              fp.farm_name, fp.farm_location, fp.farm_description, fp.is_verified,
              fp.profile_image as farm_image, fp.certifications, fp.opening_hours, fp.social_media,
              u.id as farmer_user_id, u.first_name || ' ' || u.last_name as farmer_name,
              u.email as contact_email, u.phone as contact_phone,
              COALESCE(AVG(r.rating), 0) as avg_rating, COUNT(DISTINCT r.id) as review_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.farmer_id
       LEFT JOIN users u ON u.id = p.farmer_id
       LEFT JOIN product_reviews r ON r.product_id = p.id AND r.is_approved = true
       WHERE p.id = $1 AND p.status = 'published'
       GROUP BY p.id, c.name, c.name_az, c.name_ru, c.slug, fp.farm_name, fp.farm_location, fp.farm_description,
                fp.is_verified, fp.profile_image, fp.certifications, fp.opening_hours, fp.social_media,
                u.id, u.first_name, u.last_name, u.email, u.phone`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Product not found' });

    // Fetch product images
    const images = await db.query(
      'SELECT * FROM product_images WHERE product_id=$1 ORDER BY is_primary DESC, sort_order ASC',
      [req.params.id]
    );
    rows[0].images = images.rows;

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/products — create (farmer only)
router.post('/', authenticate, requireFarmer, async (req, res) => {
  const {
    name, description, price, sku, stock_quantity,
    unit, category_id, is_organic, is_seasonal, harvest_date, expiry_date,
    available_from, available_until, weight, is_featured,
  } = req.body;

  const parsedPrice = Number(price);
  const parsedSalePrice = null;
  const parsedStock = stock_quantity === undefined || stock_quantity === ''
    ? 0
    : Number(stock_quantity);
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
          unit, category_id, is_organic, is_seasonal, harvest_date, expiry_date,
          available_from, available_until, weight, is_featured, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'pending_review')
       RETURNING *`,
      [
        req.user.id, name.trim(), slug, description, parsedPrice, parsedSalePrice, sku || null,
        parsedStock, unit || 'kg', category_id || null,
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
      unit, category_id, is_organic, is_seasonal, harvest_date, expiry_date,
      available_from, available_until, weight, is_featured, status,
    } = req.body;

    const parsedPrice = price === undefined ? undefined : Number(price);
    const parsedSalePrice = null;
    const salePriceProvided = true;
    const parsedStock = stock_quantity === undefined ? undefined : Number(stock_quantity);
    if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }
    if (parsedStock !== undefined && (!Number.isInteger(parsedStock) || parsedStock < 0)) {
      return res.status(400).json({ error: 'Stock quantity must be a non-negative whole number' });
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
         stock_quantity=COALESCE($6,stock_quantity), unit=COALESCE($7,unit),
         category_id=COALESCE($8,category_id), is_organic=COALESCE($9,is_organic),
         is_seasonal=COALESCE($10,is_seasonal), harvest_date=$11, expiry_date=$12,
         available_from=$13, available_until=$14, weight=COALESCE($15,weight),
         is_featured=COALESCE($16,is_featured), status=COALESCE($17,status),
         updated_at=NOW()
       WHERE id=$18 RETURNING *`,
      [name, description, parsedPrice, parsedSalePrice, sku, parsedStock, unit, category_id,
       is_organic, is_seasonal, harvest_date, expiry_date, available_from, available_until,
       weight, req.user.role === 'admin' ? is_featured : null, effectiveStatus, req.params.id,
       salePriceProvided]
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
