import type {
  CoordinatesPoint,
  Corridor,
  EcoCompareResponse,
  HealthResponse,
  NearbyPlace,
  PlaceResult,
  RoutePlanResponse,
  TransportOperator,
  VehicleTelemetry,
  VoiceParseResponse,
} from '../types/transit';

const RAW_BASE_URL = import.meta.env.VITE_API_URL;
if (!RAW_BASE_URL) {
  throw new Error('VITE_API_URL environment variable is not configured.');
}
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function checkBackendHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health');
}

export async function searchPlaces(
  query: string,
  options?: { category?: string; stepFreeOnly?: boolean; limit?: number }
): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(options?.limit ?? 15),
  });
  if (options?.category) params.set('category', options.category);
  if (options?.stepFreeOnly) params.set('stepFreeOnly', 'true');

  const data = await requestJson<{ count: number; places: PlaceResult[] }>(
    `/api/places/search?${params.toString()}`
  );
  return data.places || [];
}

export async function fetchNearbyPlaces(
  lat: number,
  lng: number,
  options?: { category?: string; radiusKm?: number; limit?: number; stepFreeOnly?: boolean }
): Promise<NearbyPlace[]> {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radiusKm: String(options?.radiusKm ?? 15),
    limit: String(options?.limit ?? 30),
  });
  if (options?.category) params.set('category', options.category);
  if (options?.stepFreeOnly) params.set('stepFreeOnly', 'true');

  const data = await requestJson<{ count: number; places: NearbyPlace[] }>(
    `/api/places/nearby?${params.toString()}`
  );
  return data.places || [];
}

export function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ name: string; address: string; area: string; lat: number; lng: number }> {
  return requestJson(`/api/places/reverse?lat=${lat}&lng=${lng}`);
}

export function planRoutes(payload: {
  origin: CoordinatesPoint;
  destination: CoordinatesPoint;
  filter?: string;
  stepFreeOnly?: boolean;
}): Promise<RoutePlanResponse> {
  return requestJson<RoutePlanResponse>('/api/routes/plan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function parseVoiceTranscript(query: string): Promise<VoiceParseResponse> {
  return requestJson<VoiceParseResponse>('/api/routes/voice-parse', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}

export async function fetchPresetCorridors(): Promise<Corridor[]> {
  const data = await requestJson<{ count: number; corridors: Corridor[] }>(
    '/api/routes/corridors?preset=true'
  );
  return data.corridors || [];
}

export async function fetchAllCorridors(operator?: string): Promise<Corridor[]> {
  const query = operator ? `?operator=${encodeURIComponent(operator)}` : '';
  const data = await requestJson<{ count: number; corridors: Corridor[] }>(
    `/api/routes/corridors${query}`
  );
  return data.corridors || [];
}

export async function fetchOperators(): Promise<TransportOperator[]> {
  const data = await requestJson<{ count: number; operators: TransportOperator[] }>(
    '/api/transit/operators'
  );
  return data.operators || [];
}

export async function fetchVehicles(operator?: string): Promise<VehicleTelemetry[]> {
  const query = operator ? `?operator=${encodeURIComponent(operator)}` : '';
  const data = await requestJson<{ count: number; vehicles: VehicleTelemetry[] }>(
    `/api/transit/vehicles${query}`
  );
  return data.vehicles || [];
}

export function fetchEcoComparison(distanceKm: number): Promise<EcoCompareResponse> {
  return requestJson<EcoCompareResponse>(
    `/api/environment/compare?distanceKm=${encodeURIComponent(distanceKm)}`
  );
}

export function submitCompletedTrip(payload: {
  clientId: string;
  originName: string;
  originLat: number;
  originLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  mode: string;
  corridorCode?: string;
  roadDistanceKm: number;
  straightDistanceKm: number;
  durationMins: number;
  fareInr: number;
  fareStatus?: string;
}) {
  return requestJson('/api/environment/trips/complete', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function submitSosAlert(payload: {
  clientId: string;
  lat?: number | null;
  lng?: number | null;
  notes?: string;
}) {
  return requestJson<{
    alert: { id: string; nearestHub?: string | null; createdAt: string };
    helplines: Record<string, string>;
  }>('/api/user/sos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
