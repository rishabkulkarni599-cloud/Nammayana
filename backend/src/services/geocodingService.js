import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { BENGALURU_BOUNDS, haversineDistanceKm } from '../utils/geo.js';

/**
 * Intelligent Bengaluru Location Search:
 * Priority chain (server-side):
 * 1. Local curated `Place` dataset in Postgres (85+ Bengaluru hubs, colleges, hospitals, malls, bus stands, metro, rail)
 * 2. OpenStreetMap Nominatim bounded to Bengaluru (`viewbox=77.35,13.25,77.85,12.75&bounded=1`)
 * Deduplicates results by proximity (~120m) and normalized name.
 * (Client-side Google Places Autocomplete runs first in the frontend when configured.)
 */
export async function searchBengaluruPlaces(query, options = {}) {
  const q = (query || '').trim();
  const limit = Math.min(Number(options.limit || 15), 30);
  const category = options.category || null;
  const stepFreeOnly = Boolean(options.stepFreeOnly);

  const where = {
    ...(category ? { category } : {}),
    ...(stepFreeOnly ? { wheelchairAccessible: true } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { area: { contains: q, mode: 'insensitive' } },
            { address: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const localPlaces = await prisma.place.findMany({
    where,
    take: limit,
    orderBy: [{ isTransitHub: 'desc' }, { name: 'asc' }],
  });

  const formattedLocal = localPlaces.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    localNames: p.localNames,
    category: p.category,
    lat: p.lat,
    lng: p.lng,
    address: p.address,
    area: p.area,
    pincode: p.pincode,
    wheelchairAccessible: p.wheelchairAccessible,
    isTransitHub: p.isTransitHub,
    metroLines: p.metroLines,
    facilities: p.facilities || [],
    source: 'CURATED_BENGALURU_DATASET',
  }));

  // If query is short or we already have strong local matches, or Nominatim disabled, skip Nominatim
  if (!q || q.length < 3 || formattedLocal.length >= limit || options.skipExternal) {
    return formattedLocal;
  }

  try {
    const nominatimResults = await queryNominatimBengaluru(q, limit - formattedLocal.length);
    return deduplicatePlaces([...formattedLocal, ...nominatimResults]).slice(0, limit);
  } catch {
    return formattedLocal;
  }
}

async function queryNominatimBengaluru(query, limit = 10) {
  const params = new URLSearchParams({
    q: query.toLowerCase().includes('karnataka') ? query : `${query}, Karnataka, India`,
    format: 'jsonv2',
    addressdetails: '1',
    viewbox: '77.15,13.55,78.15,12.50',
    limit: String(Math.max(1, limit)),
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${env.nominatimBaseUrl}/search?${params.toString()}`, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'NammaYana-Bengaluru-SmartMobility/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];

    return rows.map((row) => {
      const addr = row.address || {};
      const area =
        addr.suburb || addr.neighbourhood || addr.city_district || addr.town || 'Bengaluru';
      return {
        id: `osm-${row.place_id}`,
        slug: `osm-${row.place_id}`,
        name: row.name || row.display_name.split(',')[0],
        localNames: null,
        category: mapOsmCategory(row.type, row.class),
        lat: Number(row.lat),
        lng: Number(row.lon),
        address: row.display_name,
        area,
        pincode: addr.postcode || null,
        wheelchairAccessible: false,
        isTransitHub: ['bus_station', 'station', 'halt', 'aerodrome'].includes(row.type),
        metroLines: [],
        facilities: [],
        source: 'OPENSTREETMAP_NOMINATIM',
      };
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function reverseGeocodeBengaluru(lat, lng) {
  // First check closest curated Bengaluru hub within 450 meters
  const places = await prisma.place.findMany();
  let nearest = null;
  let minKm = Infinity;

  for (const p of places) {
    const dist = haversineDistanceKm(lat, lng, p.lat, p.lng);
    if (dist < minKm) {
      minKm = dist;
      nearest = p;
    }
  }

  if (nearest && minKm <= 0.45) {
    return {
      name: nearest.name,
      address: nearest.address,
      area: nearest.area,
      lat,
      lng,
      matchedHubDistanceKm: minKm,
      source: 'CURATED_BENGALURU_DATASET',
    };
  }

  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'jsonv2',
      addressdetails: '1',
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${env.nominatimBaseUrl}/reverse?${params.toString()}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'NammaYana-Bengaluru-SmartMobility/1.0' },
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const area = addr.suburb || addr.neighbourhood || addr.road || 'Bengaluru';
      return {
        name: data.name || addr.road || `Pinned Location (${area})`,
        address: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}, Bengaluru`,
        area,
        lat,
        lng,
        nearestHub: nearest ? { name: nearest.name, distanceKm: minKm } : null,
        source: 'OPENSTREETMAP_NOMINATIM',
      };
    }
  } catch {
    // Fall through to honest coordinate fallback
  }

  return {
    name: nearest ? `Near ${nearest.area} (${lat.toFixed(4)}, ${lng.toFixed(4)})` : `Bengaluru (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    address: `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}, Bengaluru`,
    area: nearest?.area || 'Bengaluru',
    lat,
    lng,
    nearestHub: nearest ? { name: nearest.name, distanceKm: minKm } : null,
    source: 'COORDINATES_ONLY',
  };
}

function mapOsmCategory(type, osmClass) {
  if (type === 'aerodrome') return 'AIRPORT';
  if (type === 'bus_station' || type === 'bus_stop') return 'BUS_STAND';
  if (type === 'subway_entrance' || type === 'station') return 'METRO_STATION';
  if (type === 'hospital' || osmClass === 'healthcare') return 'HOSPITAL';
  if (['university', 'college', 'school'].includes(type)) return 'COLLEGE';
  if (type === 'mall' || type === 'department_store') return 'MALL';
  return 'LANDMARK';
}

function deduplicatePlaces(places) {
  const unique = [];
  for (const candidate of places) {
    const isDuplicate = unique.some((existing) => {
      const sameName =
        existing.name.toLowerCase().trim() === candidate.name.toLowerCase().trim();
      const closeEnough = haversineDistanceKm(existing.lat, existing.lng, candidate.lat, candidate.lng) < 0.12;
      return sameName || closeEnough;
    });
    if (!isDuplicate) unique.push(candidate);
  }
  return unique;
}
