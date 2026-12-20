import { searchBengaluruPlaces } from './geocodingService.js';

/**
 * Parses natural-language voice search queries for Bengaluru mobility:
 * - "Take me from Majestic to Electronic City"
 * - "cheapest way to reach Majestic"
 * - "how far is Bangalore Airport"
 * - "find the nearest metro station"
 */
export async function parseVoiceQuery(rawQuery) {
  const query = (rawQuery || '').trim();
  const lower = query.toLowerCase();

  // 1. Nearest transit intent
  const nearestMatch = lower.match(/nearest\s+(metro|bus|railway|train|auto|parking|cycle|bicycle)/i);
  if (nearestMatch) {
    const keyword = nearestMatch[1].toLowerCase();
    const categoryMap = {
      metro: 'METRO_STATION',
      bus: 'BUS_STAND',
      railway: 'RAILWAY_STATION',
      train: 'RAILWAY_STATION',
      auto: 'AUTO_STAND',
      parking: 'PARKING',
      cycle: 'BICYCLE_DOCK',
      bicycle: 'BICYCLE_DOCK',
    };
    return {
      intent: 'NEAREST_TRANSIT',
      targetCategory: categoryMap[keyword] || 'METRO_STATION',
      filterPreference: null,
      originQuery: null,
      destinationQuery: null,
      rawQuery: query,
    };
  }

  // 2. Origin -> Destination ("from X to Y")
  const fromToMatch = query.match(/from\s+(.+?)\s+to\s+(.+)/i);
  if (fromToMatch) {
    const originText = fromToMatch[1].trim();
    const destText = fromToMatch[2].trim();
    const [originMatches, destMatches] = await Promise.all([
      searchBengaluruPlaces(originText, { limit: 3, skipExternal: true }),
      searchBengaluruPlaces(destText, { limit: 3, skipExternal: true }),
    ]);

    return {
      intent: 'PLAN_ROUTE',
      filterPreference: detectFilterPreference(lower),
      originQuery: originText,
      destinationQuery: destText,
      originCandidates: originMatches,
      destinationCandidates: destMatches,
      rawQuery: query,
    };
  }

  // 3. Distance / single destination ("how far is X", "cheapest way to reach X", "go to X")
  const destOnlyMatch = query.match(
    /(?:how far is|distance to|cheapest way to reach|fastest way to reach|way to reach|go to|navigate to|take me to)\s+(.+)/i
  );
  if (destOnlyMatch) {
    const destText = destOnlyMatch[1].replace(/\?+$/, '').trim();
    const normalizedDest = destText.replace(/bangalore airport/i, 'Kempegowda International Airport');
    const destMatches = await searchBengaluruPlaces(normalizedDest, { limit: 5, skipExternal: false });

    return {
      intent: lower.includes('how far') || lower.includes('distance') ? 'CHECK_DISTANCE' : 'PLAN_ROUTE',
      filterPreference: detectFilterPreference(lower),
      originQuery: null,
      destinationQuery: destText,
      originCandidates: [],
      destinationCandidates: destMatches,
      rawQuery: query,
    };
  }

  // 4. Fallback location search
  const matches = await searchBengaluruPlaces(query, { limit: 5 });
  return {
    intent: 'SEARCH_LOCATION',
    filterPreference: detectFilterPreference(lower),
    originQuery: null,
    destinationQuery: query,
    destinationCandidates: matches,
    rawQuery: query,
  };
}

function detectFilterPreference(lower) {
  if (lower.includes('cheap') || lower.includes('lowest fare') || lower.includes('budget')) return 'cheapest';
  if (lower.includes('fast') || lower.includes('quick')) return 'fastest';
  if (lower.includes('green') || lower.includes('eco') || lower.includes('co2') || lower.includes('emission')) {
    return 'lowest_emission';
  }
  if (lower.includes('metro') || lower.includes('bus') || lower.includes('public')) return 'public_transport';
  return 'all';
}
