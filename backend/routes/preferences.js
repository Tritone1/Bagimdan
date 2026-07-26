const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

// GET /api/preferences
router.get('/', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT preferences FROM users WHERE id=$1',
      [req.user.id]
    );
    res.json(rows[0]?.preferences || {});
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

// PUT /api/preferences
router.put('/', authenticate, async (req, res) => {
  const { language, notifications_email, notifications_push, newsletter } = req.body;
  if (language !== undefined && !['en', 'az'].includes(language)) {
    return res.status(400).json({ error: 'Language must be en or az' });
  }
  const booleanFields = { notifications_email, notifications_push, newsletter };
  if (Object.values(booleanFields).some(value => value !== undefined && typeof value !== 'boolean')) {
    return res.status(400).json({ error: 'Notification and newsletter settings must be boolean values' });
  }
  const prefs = Object.fromEntries(
    Object.entries({ language, ...booleanFields }).filter(([, value]) => value !== undefined)
  );
  try {
    const { rows } = await db.query(
      `UPDATE users
       SET preferences=COALESCE(preferences, '{}'::jsonb) || $1::jsonb, updated_at=NOW()
       WHERE id=$2
       RETURNING preferences`,
      [JSON.stringify(prefs), req.user.id]
    );
    res.json({ message: 'Preferences updated', preferences: rows[0].preferences });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

module.exports = router;
