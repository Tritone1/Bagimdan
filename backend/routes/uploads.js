const express = require('express');
const router = express.Router();
const db = require('../config/database');
const {
  secureImageUpload,
  persistUploadedImage,
} = require('../middleware/upload');
const { authenticate, requireFarmer } = require('../middleware/auth');
const { moderateProduct } = require('../services/productModeration');
const { removeUploadedImage } = require('../services/imageStorage');

const discardUploadedFile = (file) =>
  removeUploadedImage(file).catch(() => undefined);

// POST /api/uploads/product-image — upload single product image
router.post('/product-image', authenticate, requireFarmer, secureImageUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  const { product_id, is_primary = false } = req.body;
  if (!product_id) {
    return res.status(400).json({ error: 'A product is required for image uploads' });
  }

  let imageUrl;

  try {
    const product = await db.query(
      'SELECT farmer_id FROM products WHERE id=$1',
      [product_id]
    );
    if (!product.rows[0]) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (req.user.role !== 'admin' && product.rows[0].farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'Not your product' });
    }

    imageUrl = await persistUploadedImage(req.file);
    const client = await db.getClient();
    let image;
    try {
      await client.query('BEGIN');
      if (is_primary === 'true') {
        await client.query(
          'UPDATE product_images SET is_primary=false WHERE product_id=$1',
          [product_id]
        );
      }
      const { rows } = await client.query(
        `INSERT INTO product_images (product_id, image_url, is_primary)
         VALUES ($1,$2,$3) RETURNING *`,
        [product_id, imageUrl, is_primary === 'true']
      );
      image = rows[0];
      if (is_primary === 'true') {
        await client.query(
          `UPDATE products
           SET image_url=$1, status='pending_review', updated_at=NOW()
           WHERE id=$2`,
          [imageUrl, product_id]
        );
      } else {
        await client.query(
          `UPDATE products
           SET image_url=COALESCE(image_url,$1),
               status='pending_review',
               updated_at=NOW()
           WHERE id=$2`,
          [imageUrl, product_id]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      await discardUploadedFile(req.file);
      return res.status(500).json({ error: 'Failed to save image record' });
    } finally {
      client.release();
    }

    try {
      const moderation = await moderateProduct(product_id, {
        imageBuffer: req.file.buffer,
        mimeType: req.file.mimetype,
      });
      delete req.file.buffer;
      return res.json({ url: imageUrl, image, moderation });
    } catch (err) {
      console.error('Image moderation failed:', err.message);
      return res.status(202).json({
        url: imageUrl,
        image,
        moderation: {
          status: 'pending_review',
          decision: 'error',
          reason: 'The image was saved safely but automated review is temporarily unavailable.',
        },
      });
    }
  } catch (err) {
    await discardUploadedFile(req.file);
    return res.status(500).json({ error: 'Failed to validate product ownership' });
  }
});

// POST /api/uploads/farm-image — upload farm profile image
router.post('/farm-image', authenticate, requireFarmer, secureImageUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  try {
    const imageUrl = await persistUploadedImage(req.file);
    await db.query('UPDATE farmer_profiles SET profile_image=$1 WHERE user_id=$2', [imageUrl, req.user.id]);
    delete req.file.buffer;
    return res.json({ url: imageUrl });
  } catch (err) {
    await discardUploadedFile(req.file);
    return res.status(500).json({ error: 'Failed to update farm image' });
  }
});

module.exports = router;
