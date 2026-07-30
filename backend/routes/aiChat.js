const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const apiKey = process.env.GEMINI_API_KEY?.trim();
const genAI = apiKey ? new GoogleGenAI({ apiKey }) : null;

const SYSTEM_PROMPT = `You are a helpful assistant for Bağımdan, an agricultural product
advertising platform in Azerbaijan. Help buyers understand seasonal farm products and help sellers
write accurate agricultural listings. Bağımdan does not provide online checkout: buyers contact
sellers directly. Keep responses concise, safe, and focused on agricultural products.`;

// POST /api/ai-chat/chat
router.post('/chat', authenticate, async (req, res) => {
  const { message, history = [] } = req.body;
  if (!String(message || '').trim()) {
    return res.status(400).json({ error: 'message required' });
  }
  if (!genAI) {
    return res.status(503).json({ error: 'AI is not configured on the server.' });
  }

  try {
    const result = await genAI.models.generateContent({
      model: process.env.GEMINI_CHAT_MODEL ||
        process.env.GEMINI_MODERATION_MODEL ||
        'gemini-3.6-flash',
      contents: [
        ...history.slice(-12).map((item) => ({
          role: item.role === 'assistant' || item.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(item.content || '') }],
        })),
        { role: 'user', parts: [{ text: String(message).trim() }] },
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
      },
    });
    const response = result.text;

    await db.query(
      `INSERT INTO ai_chat_history (user_id, user_message, ai_response)
       VALUES ($1,$2,$3)`,
      [req.user.id, String(message).trim(), response]
    ).catch(() => undefined);

    return res.json({ response });
  } catch (err) {
    console.error('Gemini error:', err.message);
    return res.status(500).json({ error: 'AI chat failed. Please try again.' });
  }
});

// GET /api/ai-chat/history
router.get('/history', authenticate, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT user_message, ai_response, created_at FROM ai_chat_history
       WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20`,
      [req.user.id]
    );
    return res.json(rows);
  } catch {
    return res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
