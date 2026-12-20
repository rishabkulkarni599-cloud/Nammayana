import express from 'express';
import { prisma } from '../config/prisma.js';
import {
  compareModeEmissions,
  getOrCreateEcoStats,
  recordCompletedTrip,
} from '../services/ecoService.js';

const router = express.Router();

// GET /api/environment/compare?distanceKm=12.5
router.get('/compare', (req, res) => {
  const distanceKm = Number(req.query.distanceKm ?? 12);
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > 150) {
    return res.status(400).json({ error: 'distanceKm must be a positive number up to 150 km.' });
  }
  res.json(compareModeEmissions(distanceKm));
});

// GET /api/environment/stats/:clientId
router.get('/stats/:clientId', async (req, res, next) => {
  try {
    const clientId = req.params.clientId;
    const [stats, recentTrips] = await Promise.all([
      getOrCreateEcoStats(clientId),
      prisma.tripLog.findMany({
        where: { clientId },
        orderBy: { completedAt: 'desc' },
        take: 15,
      }),
    ]);
    res.json({ stats, recentTrips });
  } catch (err) {
    next(err);
  }
});

// POST /api/environment/trips/complete
router.post('/trips/complete', async (req, res, next) => {
  try {
    const body = req.body || {};
    const required = ['clientId', 'originName', 'destName', 'mode', 'roadDistanceKm', 'durationMins', 'fareInr'];
    for (const field of required) {
      if (body[field] === undefined || body[field] === null || body[field] === '') {
        return res.status(400).json({ error: `Missing required field: ${field}` });
      }
    }

    const result = await recordCompletedTrip({
      clientId: String(body.clientId),
      originName: String(body.originName),
      originLat: Number(body.originLat ?? 12.9716),
      originLng: Number(body.originLng ?? 77.5946),
      destName: String(body.destName),
      destLat: Number(body.destLat ?? 12.9716),
      destLng: Number(body.destLng ?? 77.5946),
      mode: String(body.mode),
      corridorCode: body.corridorCode ? String(body.corridorCode) : null,
      roadDistanceKm: Number(body.roadDistanceKm),
      straightDistanceKm: Number(body.straightDistanceKm ?? body.roadDistanceKm),
      durationMins: Math.round(Number(body.durationMins)),
      fareInr: Number(body.fareInr),
      fareStatus: body.fareStatus || 'ESTIMATED_FARE',
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
