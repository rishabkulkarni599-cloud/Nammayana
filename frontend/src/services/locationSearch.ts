import { searchPlaces } from './api';
import type { PlaceResult } from '../types/transit';

// High-density local Bengaluru locality index so small areas, stages, blocks,
// and common spelling variants always produce fast, accurate suggestions.
const BENGALURU_LOCALITIES_INDEX: PlaceResult[] = [
  {
    id: 'loc-jayanagar',
    slug: 'jayanagar-bengaluru',
    name: 'Jayanagar',
    category: 'AREA_HUB',
    lat: 12.9299,
    lng: 77.5824,
    address: 'Jayanagar 3rd & 4th Block, South Bengaluru, Karnataka 560011',
    area: 'Jayanagar',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-jayanagar-4th-block',
    slug: 'jayanagar-4th-block-complex',
    name: 'Jayanagar 4th Block Shopping Complex & TTMC',
    category: 'BUS_STAND',
    lat: 12.9279,
    lng: 77.5844,
    address: '11th Main Rd, 4th Block, Jayanagar, Bengaluru 560011',
    area: 'Jayanagar',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-btm-layout',
    slug: 'btm-layout-bengaluru',
    name: 'BTM Layout',
    category: 'AREA_HUB',
    lat: 12.9166,
    lng: 77.6101,
    address: 'BTM Layout 1st & 2nd Stage, Outer Ring Rd, Bengaluru 560076',
    area: 'BTM Layout',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-btm-2nd-stage',
    slug: 'btm-2nd-stage-bengaluru',
    name: 'BTM 2nd Stage',
    category: 'AREA_HUB',
    lat: 12.9128,
    lng: 77.6092,
    address: '16th Main Rd, BTM 2nd Stage, Bengaluru 560076',
    area: 'BTM 2nd Stage',
    wheelchairAccessible: false,
    isTransitHub: false,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-btm-1st-stage',
    slug: 'btm-1st-stage-water-tank',
    name: 'BTM 1st Stage (Water Tank)',
    category: 'BUS_STAND',
    lat: 12.9163,
    lng: 77.6109,
    address: '100 Feet Ring Rd, BTM Layout 1st Stage, Bengaluru 560068',
    area: 'BTM 1st Stage',
    wheelchairAccessible: false,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-silk-board',
    slug: 'central-silk-board-junction',
    name: 'Central Silk Board Junction',
    category: 'BUS_STAND',
    lat: 12.9177,
    lng: 77.6238,
    address: 'Outer Ring Rd & Hosur Rd Junction, BTM Layout, Bengaluru 560068',
    area: 'Silk Board',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-hsr-layout',
    slug: 'hsr-layout-bengaluru',
    name: 'HSR Layout (BDA Complex / Sector 3)',
    category: 'AREA_HUB',
    lat: 12.9121,
    lng: 77.6446,
    address: '14th Main Rd, Sector 3, HSR Layout, Bengaluru 560102',
    area: 'HSR Layout',
    wheelchairAccessible: false,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-hsr-27th-main',
    slug: 'hsr-layout-27th-main',
    name: 'HSR Layout 27th Main Road',
    category: 'AREA_HUB',
    lat: 12.9114,
    lng: 77.6475,
    address: '27th Main Rd, Sector 1 & 2, HSR Layout, Bengaluru 560102',
    area: 'HSR Layout',
    wheelchairAccessible: false,
    isTransitHub: false,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-koramangala-5th',
    slug: 'koramangala-5th-block',
    name: 'Koramangala 5th Block',
    category: 'AREA_HUB',
    lat: 12.9345,
    lng: 77.6192,
    address: '80 Feet Rd / 1st Cross Rd, Koramangala 5th Block, Bengaluru 560095',
    area: 'Koramangala 5th Block',
    wheelchairAccessible: false,
    isTransitHub: false,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-koramangala-sony-world',
    slug: 'koramangala-sony-world',
    name: 'Koramangala Sony World Signal (4th Block)',
    category: 'AREA_HUB',
    lat: 12.9362,
    lng: 77.6267,
    address: '80 Feet Rd & 100 Feet Rd Junction, Koramangala 4th Block, Bengaluru 560034',
    area: 'Koramangala',
    wheelchairAccessible: false,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-indiranagar',
    slug: 'indiranagar-cmh-100ft',
    name: 'Indiranagar (100 Feet Road / CMH Road)',
    category: 'AREA_HUB',
    lat: 12.9784,
    lng: 77.6408,
    address: '100 Feet Rd & CMH Rd, Indiranagar, Bengaluru 560038',
    area: 'Indiranagar',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-marathahalli',
    slug: 'marathahalli-bridge-junction',
    name: 'Marathahalli Bridge & Outer Ring Road',
    category: 'AREA_HUB',
    lat: 12.9569,
    lng: 77.7011,
    address: 'HAL Old Airport Rd & ORR, Marathahalli, Bengaluru 560037',
    area: 'Marathahalli',
    wheelchairAccessible: false,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-whitefield',
    slug: 'whitefield-kadugodi-itpl',
    name: 'Whitefield (ITPL / Kadugodi)',
    category: 'AREA_HUB',
    lat: 12.9855,
    lng: 77.7367,
    address: 'ITPL Main Rd, Whitefield, Bengaluru 560066',
    area: 'Whitefield',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-electronic-city',
    slug: 'electronic-city-phase-1',
    name: 'Electronic City Phase 1',
    category: 'IT_PARK',
    lat: 12.8452,
    lng: 77.6602,
    address: 'Hosur Rd, Electronic City Phase 1, Bengaluru 560100',
    area: 'Electronic City',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-majestic',
    slug: 'majestic-kempegowda-bus-station',
    name: 'Majestic (Kempegowda Bus Station & Metro)',
    category: 'BUS_STAND',
    lat: 12.9778,
    lng: 77.5713,
    address: 'Tank Bund Rd, Gandhi Nagar, Bengaluru 560009',
    area: 'Majestic',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-banashankari',
    slug: 'banashankari-ttmc-metro',
    name: 'Banashankari (TTMC & Metro Station)',
    category: 'METRO_STATION',
    lat: 12.9154,
    lng: 77.5736,
    address: 'Kanakapura Rd, Banashankari 2nd Stage, Bengaluru 560070',
    area: 'Banashankari',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-vijayanagar',
    slug: 'vijayanagar-ttmc-metro',
    name: 'Vijayanagar (TTMC & Metro Station)',
    category: 'METRO_STATION',
    lat: 12.9708,
    lng: 77.5376,
    address: 'Chord Rd, Vijayanagar, Bengaluru 560040',
    area: 'Vijayanagar',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-jp-nagar',
    slug: 'jp-nagar-metro-6th-phase',
    name: 'JP Nagar (Metro & 6th Phase)',
    category: 'METRO_STATION',
    lat: 12.9073,
    lng: 77.5732,
    address: 'Kanakapura Rd, JP Nagar, Bengaluru 560078',
    area: 'JP Nagar',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-rajajinagar',
    slug: 'rajajinagar-metro-dr-rajkumar-rd',
    name: 'Rajajinagar (Dr Rajkumar Rd & Metro)',
    category: 'METRO_STATION',
    lat: 13.0003,
    lng: 77.5498,
    address: 'Dr Rajkumar Rd, Rajajinagar, Bengaluru 560010',
    area: 'Rajajinagar',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-bellandur',
    slug: 'bellandur-ecospace-orr',
    name: 'Bellandur (Outer Ring Road / Ecospace)',
    category: 'AREA_HUB',
    lat: 12.9261,
    lng: 77.6811,
    address: 'Outer Ring Rd, Bellandur, Bengaluru 560103',
    area: 'Bellandur',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-hebbal',
    slug: 'hebbal-flyover-bus-hub',
    name: 'Hebbal Flyover',
    category: 'BUS_STAND',
    lat: 13.0358,
    lng: 77.597,
    address: 'Bellary Rd / Outer Ring Rd Junction, Hebbal, Bengaluru 560024',
    area: 'Hebbal',
    wheelchairAccessible: false,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
  {
    id: 'loc-airport',
    slug: 'kempegowda-international-airport',
    name: 'Kempegowda International Airport (BLR)',
    category: 'AIRPORT',
    lat: 13.1986,
    lng: 77.7066,
    address: 'KIAL Rd, Devanahalli, Bengaluru 560300',
    area: 'Devanahalli',
    wheelchairAccessible: true,
    isTransitHub: true,
    source: 'BENGALURU_LOCAL_INDEX',
  },
];

const SPELLING_SYNONYMS: [RegExp, string][] = [
  [/\bkoramangla\b/gi, 'koramangala'],
  [/\bindranagar\b/gi, 'indiranagar'],
  [/\bmajestik\b/gi, 'majestic'],
  [/\bwhitefeild\b/gi, 'whitefield'],
  [/\bmarthahalli\b/gi, 'marathahalli'],
  [/\bsilkboard\b/gi, 'silk board'],
  [/\becity\b|\be-city\b/gi, 'electronic city'],
  [/\bjpnagar\b/gi, 'jp nagar'],
  [/\bbtm2\b|\bbtm 2\b/gi, 'btm 2nd stage'],
  [/\bbtm1\b|\bbtm 1\b/gi, 'btm 1st stage'],
  [/\bhsr\b/gi, 'hsr layout'],
  [/\bbsk\b/gi, 'banashankari'],
  [/\bbangalore\b/gi, 'bengaluru'],
  [/\bairport\b|\bblrairport\b|\bblr\b/gi, 'kempegowda international airport'],
];

export function normalizeBengaluruQuery(raw: string): string {
  let normalized = raw.trim();
  for (const [pattern, replacement] of SPELLING_SYNONYMS) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.trim();
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function matchLocalBengaluruIndex(normalizedQuery: string): PlaceResult[] {
  if (!normalizedQuery) return BENGALURU_LOCALITIES_INDEX.slice(0, 8);
  const tokens = normalizedQuery.toLowerCase().split(/\s+/).filter(Boolean);

  return BENGALURU_LOCALITIES_INDEX.filter((item) => {
    const haystack = `${item.name} ${item.area} ${item.address}`.toLowerCase();
    return tokens.every((tk) => haystack.includes(tk));
  });
}

async function queryNominatimBengaluru(
  query: string,
  signal?: AbortSignal,
  limit = 8
): Promise<PlaceResult[]> {
  if (!query || query.length < 2) return [];

  const params = new URLSearchParams({
    q: `${query}, Bengaluru, Karnataka, India`,
    format: 'jsonv2',
    addressdetails: '1',
    viewbox: '77.35,13.25,77.85,12.75',
    bounded: '1',
    limit: String(limit),
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const rows = (await res.json()) as Array<{
    place_id: number;
    name?: string;
    display_name: string;
    lat: string;
    lon: string;
    type?: string;
    class?: string;
    address?: Record<string, string>;
  }>;

  if (!Array.isArray(rows)) return [];

  return rows.map((row) => {
    const addr = row.address || {};
    const primary =
      row.name ||
      addr.road ||
      addr.neighbourhood ||
      addr.suburb ||
      row.display_name.split(',')[0];
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.city_district ||
      addr.town ||
      'Bengaluru';

    return {
      id: `osm-${row.place_id}`,
      slug: `osm-${row.place_id}`,
      name: primary,
      category: mapOsmType(row.type, row.class),
      lat: Number(row.lat),
      lng: Number(row.lon),
      address: row.display_name,
      area,
      pincode: addr.postcode || null,
      wheelchairAccessible: false,
      isTransitHub: ['bus_station', 'station', 'halt', 'aerodrome'].includes(row.type || ''),
      source: 'OPENSTREETMAP_NOMINATIM',
    };
  });
}

function mapOsmType(type?: string, osmClass?: string): string {
  if (type === 'aerodrome') return 'AIRPORT';
  if (type === 'bus_station' || type === 'bus_stop') return 'BUS_STAND';
  if (type === 'subway_entrance' || type === 'station') return 'METRO_STATION';
  if (type === 'hospital' || osmClass === 'healthcare') return 'HOSPITAL';
  if (['university', 'college', 'school'].includes(type || '')) return 'COLLEGE';
  if (type === 'mall' || type === 'department_store') return 'MALL';
  if (osmClass === 'highway') return 'STREET_ROAD';
  return 'LOCALITY';
}

function deduplicateResults(items: PlaceResult[]): PlaceResult[] {
  const unique: PlaceResult[] = [];
  for (const cand of items) {
    const isDup = unique.some((ex) => {
      const sameName = ex.name.toLowerCase().trim() === cand.name.toLowerCase().trim();
      const close = haversineKm(ex.lat, ex.lng, cand.lat, cand.lng) < 0.14;
      return sameName && close;
    });
    if (!isDup) unique.push(cand);
  }
  return unique;
}

/**
 * Smart Bengaluru Autocomplete combining:
 * 1. Instant local Bengaluru locality/stage/block index (with spelling normalization)
 * 2. Live backend `/api/places/search`
 * 3. Direct OpenStreetMap Nominatim bounded to Bengaluru (when query >= 2 chars)
 */
export async function searchBengaluruSmart(
  rawQuery: string,
  signal?: AbortSignal
): Promise<PlaceResult[]> {
  const normalized = normalizeBengaluruQuery(rawQuery);
  const localHits = matchLocalBengaluruIndex(normalized);

  if (!normalized) {
    try {
      const backendPopular = await searchPlaces('', { limit: 10 });
      return deduplicateResults([...localHits, ...backendPopular]).slice(0, 10);
    } catch {
      return localHits.slice(0, 10);
    }
  }

  const [backendResult, osmResult] = await Promise.allSettled([
    searchPlaces(normalized, { limit: 10 }),
    normalized.length >= 2 ? queryNominatimBengaluru(normalized, signal, 8) : Promise.resolve([]),
  ]);

  const backendHits = backendResult.status === 'fulfilled' ? backendResult.value : [];
  const osmHits = osmResult.status === 'fulfilled' ? osmResult.value : [];

  const merged = deduplicateResults([...localHits, ...backendHits, ...osmHits]);
  return merged.slice(0, 12);
}

/**
 * Reverse geocode fallback using OpenStreetMap Nominatim if backend reverse fails.
 */
export async function reverseGeocodeWithOsmFallback(
  lat: number,
  lng: number,
  backendReverseFn: (lt: number, lg: number) => Promise<{ name: string; address: string; area: string; lat: number; lng: number }>
): Promise<{ name: string; address: string; area: string; lat: number; lng: number }> {
  try {
    return await backendReverseFn(lat, lng);
  } catch {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'jsonv2',
      addressdetails: '1',
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const area = addr.suburb || addr.neighbourhood || addr.road || 'Bengaluru';
      return {
        name: data.name || addr.road || area,
        address: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        area,
        lat,
        lng,
      };
    }
    throw new Error('Unable to reverse geocode current GPS coordinates.');
  }
}
