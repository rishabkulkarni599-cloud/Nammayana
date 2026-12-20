import express from 'express';
import { prisma } from '../config/prisma.js';
import { planMultimodalRoutes } from '../services/routingService.js';
import { parseVoiceQuery } from '../services/voiceParserService.js';
import { isWithinBengaluruBounds } from '../utils/geo.js';

const router = express.Router();

// GET /api/routes/corridors?preset=true&operator=BMTC
router.get('/corridors', async (req, res, next) => {
  try {
    const { preset, operator } = req.query;
    const corridors = await prisma.corridor.findMany({
      where: {
        ...(preset === 'true' ? { isPreset: true } : {}),
        ...(operator ? { operatorCode: String(operator).toUpperCase() } : {}),
      },
      orderBy: [{ isPreset: 'desc' }, { code: 'asc' }],
    });
    res.json({ count: corridors.length, corridors });
  } catch (err) {
    next(err);
  }
});

// GET /api/routes/corridors/:code
router.get('/corridors/:code', async (req, res, next) => {
  try {
    const corridor = await prisma.corridor.findUnique({
      where: { code: req.params.code.toUpperCase() },
    });
    if (!corridor) {
      return res.status(404).json({ error: 'Corridor not found.' });
    }
    res.json(corridor);
  } catch (err) {
    next(err);
  }
});

// POST /api/routes/plan
router.post('/plan', async (req, res, next) => {
  try {
    const { origin, destination, filter = 'all', stepFreeOnly = false } = req.body || {};

    if (
      !origin ||
      !destination ||
      !Number.isFinite(Number(origin.lat)) ||
      !Number.isFinite(Number(origin.lng)) ||
      !Number.isFinite(Number(destination.lat)) ||
      !Number.isFinite(Number(destination.lng))
    ) {
      return res.status(400).json({
        error: 'Both origin and destination with numeric lat and lng coordinates are required.',
      });
    }

    const parsedOrigin = {
      name: origin.name || 'Origin',
      lat: Number(origin.lat),
      lng: Number(origin.lng),
    };
    const parsedDest = {
      name: destination.name || 'Destination',
      lat: Number(destination.lat),
      lng: Number(destination.lng),
    };

    if (
      !isWithinBengaluruBounds(parsedOrigin.lat, parsedOrigin.lng) ||
      !isWithinBengaluruBounds(parsedDest.lat, parsedDest.lng)
    ) {
      return res.status(400).json({
        error: 'NammaYana currently serves Greater Bengaluru coordinates (approx lat 12.60-13.40, lng 77.20-78.00).',
      });
    }

    const plan = await planMultimodalRoutes({
      origin: parsedOrigin,
      destination: parsedDest,
      filter: String(filter),
      stepFreeOnly: Boolean(stepFreeOnly),
    });

    res.json(plan);
  } catch (err) {
    next(err);
  }
});

// POST /api/routes/voice-parse
router.post('/voice-parse', async (req, res, next) => {
  try {
    const { query } = req.body || {};
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'A text voice transcript `query` string is required.' });
    }
    const parsed = await parseVoiceQuery(query);
    res.json(parsed);
  } catch (err) {
    next(err);
  }
});

export default router;
