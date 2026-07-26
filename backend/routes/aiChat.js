const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `You are a helpful assistant for Bagimdan, an online farmers marketplace in Azerbaijan.
You help buyers find fresh farm products, answer questions about farming, nutrition, seasonal availability,
and cooking with fresh ingredients. You know about all types of farm products: dairy, meat, honey, vegetables,
fruits, eggs, grains, herbs, and more.
Always be helpful, friendly, and concise. If you don't know something, say so.
Keep responses focused on farm products and food-related topics.`;

// POST /api/ai-chat/chat
router.post('/chat', authenticate, async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const chat = model.startChat({
      history: [
        { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
        { role: 'model', parts: [{ text: 'I understand! I\'m here to help with Bagimdan — your local farmers marketplace. How can I assist you today?' }] },
        ...history.map(h => ({
          role: h.role,
          parts: [{ text: h.content }],
        })),
      ],
    });

    const result = await chat.sendMessage(message);
    const response = result.response.text();

    // Save to conversation history
    await db.query(
      `INSERT INTO ai_chat_history (user_id, user_message, ai_response)
       VALUES ($1,$2,$3)`,
      [req.user.id, message, response]
    ).catch(() => {}); // fire and forget

    res.json({ response });
  } catch (err) {
    console.error('Gemini error:', err);
    res.status(500).json({ error: 'AI chat failed. Please try again.' });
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
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

module.exports = router;
