import express from 'express';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';

const router = express.Router();

// Simple in-memory rate limit per IP (20 req/min)
const rateBuckets = new Map();
function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxReqs = 20;
  const entry = rateBuckets.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  rateBuckets.set(ip, entry);
  return entry.count <= maxReqs;
}

const LANGUAGE_NAMES = {
  en: 'English',
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
};

async function buildTransitContext(message) {
  try {
    const q = (message || '').toLowerCase();
    const [corridors, places] = await Promise.all([
      prisma.corridor.findMany({ take: 25 }),
      prisma.place.findMany({ take: 40, orderBy: { isTransitHub: 'desc' } }),
    ]);

    const matchedCorridors = corridors
      .filter(
        (c) =>
          q.includes(c.code.toLowerCase()) ||
          q.includes(c.originName.toLowerCase().split('(')[0].trim()) ||
          q.includes(c.destinationName.toLowerCase().split('(')[0].trim())
      )
      .slice(0, 6);

    const matchedPlaces = places
      .filter(
        (p) =>
          q.includes(p.name.toLowerCase().split('(')[0].trim()) ||
          (p.area && q.includes(p.area.toLowerCase()))
      )
      .slice(0, 8);

    return {
      corridors: (matchedCorridors.length ? matchedCorridors : corridors.slice(0, 6)).map((c) => ({
        code: c.code,
        from: c.originName,
        to: c.destinationName,
        distanceKm: c.distanceKm,
      })),
      places: (matchedPlaces.length ? matchedPlaces : places.slice(0, 8)).map((p) => ({
        name: p.name,
        area: p.area,
        category: p.category,
        metroLines: p.metroLines,
      })),
    };
  } catch {
    return { corridors: [], places: [] };
  }
}

async function callGemini(systemPrompt, userMessage) {
  if (!env.geminiApiKey) return null;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nUser query: ${userMessage}` }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 450,
        },
      }),
    });

    if (res.status === 429) {
      const err = new Error('Gemini free-tier quota exceeded (HTTP 429)');
      err.status = 429;
      throw err;
    }
    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    return { reply: text.trim(), provider: `gemini:${env.geminiModel}` };
  } finally {
    clearTimeout(timer);
  }
}

async function callGroq(systemPrompt, userMessage) {
  if (!env.groqApiKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.groqApiKey}`,
      },
      body: JSON.stringify({
        model: env.groqModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.3,
        max_tokens: 450,
      }),
    });

    if (res.status === 429) {
      const err = new Error('Groq free-tier quota exceeded (HTTP 429)');
      err.status = 429;
      throw err;
    }
    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty Groq response');
    return { reply: text.trim(), provider: `groq:${env.groqModel}` };
  } finally {
    clearTimeout(timer);
  }
}

router.post('/chat', async (req, res) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: 'Too many AI requests. Please wait a minute and try again.',
    });
  }

  const message = String(req.body?.message || '').trim().slice(0, 600);
  const language = String(req.body?.language || 'en');
  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const context = await buildTransitContext(message);
  const langLabel = LANGUAGE_NAMES[language] || 'English';

  const systemPrompt = [
    `You are NammaYana AI, a helpful public transit assistant for Bengaluru & surrounding towns (Whitefield, Electronic City, Sarjapur, Devanahalli, Hoskote, Nelamangala, Anekal, Doddaballapur, Kanakapura).`,
    `Respond concisely and clearly in ${langLabel}.`,
    `ONLY cite factual transport data from the provided database context below. NEVER invent bus route numbers, fares, live locations, or schedules that are not in the context. If exact live data is unavailable, clearly state that.`,
    `Database context: ${JSON.stringify(context)}`,
  ].join('\n');

  const errors = [];

  if (env.geminiApiKey) {
    try {
      const result = await callGemini(systemPrompt, message);
      if (result) return res.json(result);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (env.groqApiKey) {
    try {
      const result = await callGroq(systemPrompt, message);
      if (result) return res.json(result);
    } catch (err) {
      errors.push(err.message);
    }
  }

  return res.status(503).json({
    error:
      errors.length > 0
        ? `AI providers temporarily unavailable (${errors.join('; ')}). Normal journey planning still works.`
        : 'No free AI API key configured. Set GEMINI_API_KEY (or optional GROQ_API_KEY) in backend environment variables to enable NammaYana AI.',
    fallbackSuggestions: context.corridors.slice(0, 3),
  });
});

export default router;
