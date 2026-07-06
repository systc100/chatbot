require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : ['*'];

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

const SYSTEM_PROMPT = process.env.CHATBOT_SYSTEM_PROMPT
  || '你是一个友好、专业的网站客服助手。请用简洁清晰的语言回答用户问题。';

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    aiConfigured: Boolean(openai),
  });
});

app.post('/api/chat', async (req, res) => {
  if (!openai) {
    return res.status(503).json({
      error: 'AI service not configured. Please set OPENAI_API_KEY.',
    });
  }

  const { messages } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  const validRoles = new Set(['user', 'assistant']);
  const sanitized = messages
    .filter((m) => m && validRoles.has(m.role) && typeof m.content === 'string')
    .slice(-20);

  if (sanitized.length === 0) {
    return res.status(400).json({ error: 'No valid messages provided' });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...sanitized,
      ],
      max_tokens: 1024,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content || '抱歉，我暂时无法回答这个问题。';

    res.json({ reply });
  } catch (err) {
    console.error('OpenAI API error:', err.message);
    res.status(500).json({ error: 'Failed to get AI response' });
  }
});

app.listen(PORT, () => {
  console.log(`Chatbot server running at http://localhost:${PORT}`);
  if (!openai) {
    console.warn('Warning: OPENAI_API_KEY not set. Chat API will return 503.');
  }
});
