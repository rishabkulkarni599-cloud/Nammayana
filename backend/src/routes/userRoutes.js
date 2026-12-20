import express from 'express';
import { prisma } from '../config/prisma.js';
import { EMERGENCY_HELPLINES, SUPPORTED_LANGUAGES } from '../utils/constants.js';
import { haversineDistanceKm } from '../utils/geo.js';

const router = express.Router();

// GET /api/user/preferences/:clientId
router.get('/preferences/:clientId', async (req, res, next) => {
  try {
    const clientId = req.params.clientId;
    let prefs = await prisma.userPreference.findUnique({ where: { clientId } });
    if (!prefs) {
      prefs = await prisma.userPreference.create({ data: { clientId } });
    }
    res.json(prefs);
  } catch (err) {
    next(err);
  }
});

// PUT /api/user/preferences/:clientId
router.put('/preferences/:clientId', async (req, res, next) => {
  try {
    const clientId = req.params.clientId;
    const {
      language,
      mapEngine,
      largeText,
      highContrast,
      stepFreeOnly,
      audioAnnouncements,
    } = req.body || {};

    const validLangCodes = SUPPORTED_LANGUAGES.map((l) => l.code);
    if (language && !validLangCodes.includes(language)) {
      return res.status(400).json({ error: `Unsupported language code. Supported: ${validLangCodes.join(', ')}` });
    }

    const updated = await prisma.userPreference.upsert({
      where: { clientId },
      update: {
        ...(language !== undefined ? { language } : {}),
        ...(mapEngine !== undefined ? { mapEngine } : {}),
        ...(largeText !== undefined ? { largeText: Boolean(largeText) } : {}),
        ...(highContrast !== undefined ? { highContrast: Boolean(highContrast) } : {}),
        ...(stepFreeOnly !== undefined ? { stepFreeOnly: Boolean(stepFreeOnly) } : {}),
        ...(audioAnnouncements !== undefined ? { audioAnnouncements: Boolean(audioAnnouncements) } : {}),
      },
      create: {
        clientId,
        language: language || 'en',
        mapEngine: mapEngine || 'LEAFLET_OSM',
        largeText: Boolean(largeText),
        highContrast: Boolean(highContrast),
        stepFreeOnly: Boolean(stepFreeOnly),
        audioAnnouncements: Boolean(audioAnnouncements),
      },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// POST /api/user/sos
router.post('/sos', async (req, res, next) => {
  try {
    const { clientId = 'anonymous', lat, lng, notes } = req.body || {};
    const parsedLat = Number.isFinite(Number(lat)) ? Number(lat) : null;
    const parsedLng = Number.isFinite(Number(lng)) ? Number(lng) : null;

    let nearestHub = null;
    if (parsedLat !== null && parsedLng !== null) {
      const hubs = await prisma.place.findMany({ where: { isTransitHub: true } });
      let minKm = Infinity;
      for (const h of hubs) {
        const d = haversineDistanceKm(parsedLat, parsedLng, h.lat, h.lng);
        if (d < minKm) {
          minKm = d;
          nearestHub = `${h.name} (${d.toFixed(2)} km)`;
        }
      }
    }

    const alert = await prisma.sosAlert.create({
      data: {
        clientId: String(clientId),
        lat: parsedLat,
        lng: parsedLng,
        nearestHub,
        notes: notes ? String(notes) : null,
      },
    });

    res.status(201).json({
      alert,
      helplines: EMERGENCY_HELPLINES,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/user/sos/:clientId
router.get('/sos/:clientId', async (req, res, next) => {
  try {
    const alerts = await prisma.sosAlert.findMany({
      where: { clientId: req.params.clientId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({ alerts, helplines: EMERGENCY_HELPLINES });
  } catch (err) {
    next(err);
  }
});

export default router;
