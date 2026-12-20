import { env } from '../config/env.js';
import {
  BENGALURU_ROAD_CURVATURE_FACTOR,
  haversineDistanceKm,
} from '../utils/geo.js';

/**
 * Fetches actual road network distance, duration, and full GeoJSON polyline
 * from OSRM (`router.project-osrm.org`).
 * Falls back to Bengaluru road-curvature Haversine ONLY if OSRM is offline/unreachable.
 */
export async function getRoadRouteGeometry(origin, destination, profile = 'driving') {
  const straightLineDistanceKm = haversineDistanceKm(
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng
  );

  const osrmProfile = profile === 'foot' || profile === 'walking'
    ? 'foot'
    : profile === 'bike' || profile === 'cycling'
      ? 'bicycle'
      : 'driving';

  const url = `${env.osrmBaseUrl}/route/v1/${osrmProfile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=true`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'NammaYana-Bengaluru-Backend/1.0' },
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }

    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route || !route.geometry) {
      throw new Error('OSRM returned no route geometry');
    }

    const roadDistanceKm = Number((route.distance / 1000).toFixed(2));
    const osrmDurationMins = Math.max(1, Math.round(route.duration / 60));

    return {
      straightLineDistanceKm,
      roadDistanceKm,
      osrmDurationMins,
      geometry: route.geometry,
      geometrySource: 'OSRM_LIVE',
      isFallback: false,
      legs: route.legs || [],
    };
  } catch (err) {
    // Offline fallback using Bengaluru road-curvature factor (never fabricated as OSRM live)
    const fallbackRoadKm = Number(
      Math.max(straightLineDistanceKm, straightLineDistanceKm * BENGALURU_ROAD_CURVATURE_FACTOR).toFixed(2)
    );
    const avgKmh = osrmProfile === 'foot' ? 4.8 : osrmProfile === 'bicycle' ? 14 : 20;
    const fallbackDurationMins = Math.max(1, Math.round((fallbackRoadKm / avgKmh) * 60));

    return {
      straightLineDistanceKm,
      roadDistanceKm: fallbackRoadKm,
      osrmDurationMins: fallbackDurationMins,
      geometry: {
        type: 'LineString',
        coordinates: [
          [origin.lng, origin.lat],
          [destination.lng, destination.lat],
        ],
      },
      geometrySource: 'HAVERSINE_CURVATURE_FALLBACK',
      isFallback: true,
      fallbackReason: err.message,
      legs: [],
    };
  }
}
