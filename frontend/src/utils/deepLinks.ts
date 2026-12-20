import type { CoordinatesPoint } from '../types/transit';

export interface RouteCoordinatesPayload {
  pickupLat: number;
  pickupLng: number;
  dropLat: number;
  dropLng: number;
  pickupName: string;
  dropName: string;
}

export function extractRouteCoordinates(
  origin: CoordinatesPoint,
  destination: CoordinatesPoint
): RouteCoordinatesPayload {
  return {
    pickupLat: origin.lat,
    pickupLng: origin.lng,
    dropLat: destination.lat,
    dropLng: destination.lng,
    pickupName: origin.name,
    dropName: destination.name,
  };
}

export function buildUberDeepLink(coords: RouteCoordinatesPayload): string {
  const params = new URLSearchParams({
    action: 'setPickup',
    'pickup[latitude]': String(coords.pickupLat),
    'pickup[longitude]': String(coords.pickupLng),
    'pickup[nickname]': coords.pickupName,
    'dropoff[latitude]': String(coords.dropLat),
    'dropoff[longitude]': String(coords.dropLng),
    'dropoff[nickname]': coords.dropName,
  });
  return `https://m.uber.com/ul/?${params.toString()}`;
}

export function buildGoogleMapsUrl(
  coords: RouteCoordinatesPayload,
  travelmode: 'driving' | 'walking' | 'transit'
): string {
  const params = new URLSearchParams({
    api: '1',
    origin: `${coords.pickupLat},${coords.pickupLng}`,
    destination: `${coords.dropLat},${coords.dropLng}`,
    travelmode,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function formatCoordinatesClipboardText(coords: RouteCoordinatesPayload): string {
  return [
    `Pickup: ${coords.pickupName}`,
    `Pickup Coordinates: ${coords.pickupLat.toFixed(6)}, ${coords.pickupLng.toFixed(6)}`,
    '',
    `Destination: ${coords.dropName}`,
    `Destination Coordinates: ${coords.dropLat.toFixed(6)}, ${coords.dropLng.toFixed(6)}`,
  ].join('\n');
}

export async function copyCoordinatesToClipboard(
  coords: RouteCoordinatesPayload
): Promise<boolean> {
  const text = formatCoordinatesClipboardText(coords);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const EXTERNAL_PROVIDER_URLS = {
  rapido: 'https://www.rapido.bike',
  ola: 'https://book.olacabs.com/',
  nammaYatri: 'https://nammayatri.in',
};
