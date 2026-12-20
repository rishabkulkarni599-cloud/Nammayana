// Haversine straight-line distance in kilometers between two lat/lng coordinates
export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371.0088;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(3));
}

// Bengaluru bounding box for location validation & Nominatim queries
export const BENGALURU_BOUNDS = {
  minLng: 77.35,
  maxLat: 13.25,
  maxLng: 77.85,
  minLat: 12.75,
  viewbox: '77.35,13.25,77.85,12.75',
  center: { lat: 12.9716, lng: 77.5946 },
};

export function isWithinBengaluruBounds(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= BENGALURU_BOUNDS.minLat - 0.15 &&
    lat <= BENGALURU_BOUNDS.maxLat + 0.15 &&
    lng >= BENGALURU_BOUNDS.minLng - 0.15 &&
    lng <= BENGALURU_BOUNDS.maxLng + 0.15
  );
}

// Bengaluru road-curvature factor (used ONLY when OSRM is offline/unreachable)
export const BENGALURU_ROAD_CURVATURE_FACTOR = 1.32;
