const express = require('express');
const router = express.Router();
const db = require('../config/database');
const upload = require('../middleware/upload');
const { authenticate, requireFarmer } = require('../middleware/auth');
const path = require('path');

// POST /api/uploads/product-image — upload single product image
router.post('/product-image', authenticate, requireFarmer, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  const { product_id, is_primary = false } = req.body;

  const imageUrl = `/uploads/${req.file.filename}`;

  if (product_id) {
    try {
      if (is_primary === 'true') {
        await db.query('UPDATE product_images SET is_primary=false WHERE product_id=$1', [product_id]);
      }
      const { rows } = await db.query(
        `INSERT INTO product_images (product_id, image_url, is_primary)
         VALUES ($1,$2,$3) RETURNING *`,
        [product_id, imageUrl, is_primary === 'true']
      );
      // Update product main image_url
      if (is_primary === 'true') {
        await db.query('UPDATE products SET image_url=$1 WHERE id=$2', [imageUrl, product_id]);
      } else {
        const existing = await db.query('SELECT image_url FROM products WHERE id=$1', [product_id]);
        if (!existing.rows[0]?.image_url) {
          await db.query('UPDATE products SET image_url=$1 WHERE id=$2', [imageUrl, product_id]);
        }
      }
      return res.json({ url: imageUrl, image: rows[0] });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to save image record' });
    }
  }

  res.json({ url: imageUrl });
});

// POST /api/uploads/farm-image — upload farm profile image
router.post('/farm-image', authenticate, requireFarmer, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  const imageUrl = `/uploads/${req.file.filename}`;

  try {
    await db.query('UPDATE farmer_profiles SET profile_image=$1 WHERE user_id=$2', [imageUrl, req.user.id]);
    res.json({ url: imageUrl });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update farm image' });
  }
});

module.exports = router;
