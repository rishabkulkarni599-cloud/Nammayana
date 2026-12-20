import express from 'express';
import { prisma } from '../config/prisma.js';

const router = express.Router();

// GET /api/transit/operators?classification=GOVERNMENT|PUBLIC_UTILITY|PRIVATE_AGGREGATOR
router.get('/operators', async (req, res, next) => {
  try {
    const { classification } = req.query;
    const operators = await prisma.transportOperator.findMany({
      where: classification ? { classification: String(classification).toUpperCase() } : undefined,
      orderBy: [{ classification: 'asc' }, { name: 'asc' }],
    });
    res.json({ count: operators.length, operators });
  } catch (err) {
    next(err);
  }
});

// GET /api/transit/vehicles?operator=BMTC&corridor=KIA-9
router.get('/vehicles', async (req, res, next) => {
  try {
    const { operator, corridor, stepFreeOnly } = req.query;
    const vehicles = await prisma.vehicleTelemetry.findMany({
      where: {
        ...(operator ? { operatorCode: String(operator).toUpperCase() } : {}),
        ...(corridor ? { corridorCode: String(corridor).toUpperCase() } : {}),
        ...(stepFreeOnly === 'true' ? { isStepFree: true } : {}),
      },
      orderBy: [{ operatorCode: 'asc' }, { corridorCode: 'asc' }],
    });
    res.json({ count: vehicles.length, vehicles });
  } catch (err) {
    next(err);
  }
});

// POST /api/transit/vehicles/:registrationNumber/telemetry
// Accepts real telemetry updates without fabricating GPS coordinates
router.post('/vehicles/:registrationNumber/telemetry', async (req, res, next) => {
  try {
    const reg = req.params.registrationNumber.toUpperCase();
    const { currentLat, currentLng, speedKmh, nextStop, etaMinutes, occupancy, sourceNote } =
      req.body || {};

    const hasCoords = Number.isFinite(Number(currentLat)) && Number.isFinite(Number(currentLng));

    const updated = await prisma.vehicleTelemetry.update({
      where: { registrationNumber: reg },
      data: {
        currentLat: hasCoords ? Number(currentLat) : null,
        currentLng: hasCoords ? Number(currentLng) : null,
        speedKmh: Number.isFinite(Number(speedKmh)) ? Number(speedKmh) : null,
        nextStop: nextStop ? String(nextStop) : undefined,
        etaMinutes: Number.isFinite(Number(etaMinutes)) ? Number(etaMinutes) : null,
        occupancy: occupancy ? String(occupancy) : undefined,
        gpsStatus: hasCoords ? 'LIVE_GPS' : 'LIVE_TRACKING_UNAVAILABLE',
        sourceNote: sourceNote || (hasCoords ? 'Real-time AVL telemetry ingested.' : 'GPS signal lost.'),
        lastUpdatedAt: new Date(),
      },
    });

    res.json(updated);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Vehicle registration number not found.' });
    }
    next(err);
  }
});

export default router;
