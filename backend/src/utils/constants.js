export const DATA_STATUS_BADGES = {
  LIVE_GPS: 'LIVE_GPS',
  RECENTLY_UPDATED: 'RECENTLY_UPDATED',
  SCHEDULED: 'SCHEDULED',
  ESTIMATED_FARE: 'ESTIMATED_FARE',
  LIVE_TRACKING_UNAVAILABLE: 'LIVE_TRACKING_UNAVAILABLE',
};

// Emissions in kg CO2 per passenger-km (India / Bengaluru urban transit benchmarks)
export const EMISSION_FACTORS_KG_PER_PKM = {
  WALKING: 0,
  CYCLING: 0,
  SUBURBAN_RAIL: 0.014,
  METRO: 0.028,
  BMTC_ORDINARY: 0.045,
  BMTC_VAJRA_AC: 0.058,
  BMTC_VAYU_VAJRA: 0.062,
  TWO_WHEELER: 0.049,
  AUTO_RICKSHAW: 0.078,
  CAB: 0.171, // Single-occupant car baseline
};

export const CAR_BASELINE_KG_PER_PKM = EMISSION_FACTORS_KG_PER_PKM.CAB;

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
];

export const EMERGENCY_HELPLINES = {
  nationalEmergency: '112',
  police: '100',
  ambulance: '108',
  womenHelpline: '1091',
  bmtcHelpline: '1800-425-1663',
  nammaMetroHelpline: '1800-425-12345',
  railwayHelpline: '139',
  rpfSecurity: '182',
  bengaluruTrafficPolice: '1095',
};

export const ECO_BADGES = [
  { id: 'first-green-ride', title: 'Namma Green Starter', minTrips: 1, minCo2SavedKg: 0.5 },
  { id: 'metro-commuter', title: 'Metro & Bus Champion', minTrips: 5, minCo2SavedKg: 5 },
  { id: 'bengaluru-clean-air', title: 'Bengaluru Clean Air Hero', minTrips: 15, minCo2SavedKg: 20 },
  { id: 'tree-saver', title: 'Lalbagh Tree Guardian', minTrips: 30, minCo2SavedKg: 50 },
];
