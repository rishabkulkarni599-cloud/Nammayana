import express from 'express';
import { prisma } from '../config/prisma.js';
import { haversineDistanceKm } from '../utils/geo.js';
import { reverseGeocodeBengaluru, searchBengaluruPlaces } from '../services/geocodingService.js';

const router = express.Router();

// GET /api/places/search?q=...&category=...&stepFreeOnly=true&limit=15
router.get('/search', async (req, res, next) => {
  try {
    const { q = '', category, stepFreeOnly, limit } = req.query;
    const places = await searchBengaluruPlaces(String(q), {
      category: category ? String(category).toUpperCase() : null,
      stepFreeOnly: stepFreeOnly === 'true',
      limit: limit ? Number(limit) : 15,
    });
    res.json({ count: places.length, places });
  } catch (err) {
    next(err);
  }
});

// GET /api/places/reverse?lat=12.9716&lng=77.5946
router.get('/reverse', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: 'Valid numeric lat and lng query parameters are required.' });
    }
    const result = await reverseGeocodeBengaluru(lat, lng);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/places/nearby?lat=12.9716&lng=77.5946&category=METRO_STATION&radiusKm=5&limit=20
router.get('/nearby', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat ?? 12.9716);
    const lng = Number(req.query.lng ?? 77.5946);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: 'Valid numeric lat and lng are required.' });
    }

    const radiusKm = Number(req.query.radiusKm ?? 8);
    const limit = Math.min(Number(req.query.limit ?? 25), 50);
    const category = req.query.category ? String(req.query.category).toUpperCase() : null;
    const stepFreeOnly = req.query.stepFreeOnly === 'true';

    const transportCategories = [
      'BUS_STAND',
      'METRO_STATION',
      'RAILWAY_STATION',
      'AUTO_STAND',
      'PARKING',
      'BICYCLE_DOCK',
      'AIRPORT',
    ];

    const places = await prisma.place.findMany({
      where: {
        category: category ? category : { in: transportCategories },
        ...(stepFreeOnly ? { wheelchairAccessible: true } : {}),
      },
    });

    const sorted = places
      .map((p) => {
        const straightDistanceKm = haversineDistanceKm(lat, lng, p.lat, p.lng);
        const estimatedWalkMins = Math.max(1, Math.round((straightDistanceKm * 1.25 / 4.5) * 60));
        return {
          ...p,
          distanceKm: straightDistanceKm,
          estimatedWalkMins,
        };
      })
      .filter((p) => p.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);

    res.json({
      center: { lat, lng },
      radiusKm,
      count: sorted.length,
      places: sorted,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/places/:idOrSlug
router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const key = req.params.idOrSlug;
    const place = await prisma.place.findFirst({
      where: { OR: [{ id: key }, { slug: key }] },
    });
    if (!place) {
      return res.status(404).json({ error: 'Place not found.' });
    }
    res.json(place);
  } catch (err) {
    next(err);
  }
});

export default router;
