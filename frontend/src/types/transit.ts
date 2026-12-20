export type DataStatusBadge =
  | 'LIVE_GPS'
  | 'RECENTLY_UPDATED'
  | 'SCHEDULED'
  | 'ESTIMATED_FARE'
  | 'LIVE_TRACKING_UNAVAILABLE';

export type AppTab =
  | 'home'
  | 'map'
  | 'transport'
  | 'fleet'
  | 'environment'
  | 'nearby'
  | 'bmtc'
  | 'metro'
  | 'rides';

export type LanguageCode = 'en' | 'kn' | 'hi' | 'ta' | 'te' | 'ml' | 'mr' | 'bn';

export interface PlaceResult {
  id: string;
  slug: string;
  name: string;
  localNames?: Record<string, string> | null;
  category: string;
  lat: number;
  lng: number;
  address: string;
  area: string;
  pincode?: string | null;
  wheelchairAccessible: boolean;
  isTransitHub: boolean;
  metroLines?: string[];
  facilities?: string[];
  source?: string;
}

export interface NearbyPlace extends PlaceResult {
  distanceKm: number;
  estimatedWalkMins: number;
}

export interface CoordinatesPoint {
  name: string;
  lat: number;
  lng: number;
  area?: string;
}

export interface RouteStep {
  instruction: string;
  mode: string;
  durationMins: number;
  distanceKm: number;
  corridorCode?: string;
}

export interface RouteOption {
  id: string;
  operatorCode: string;
  operatorName: string;
  mode: string;
  category: 'PUBLIC_TRANSPORT' | 'CAB_AUTO' | 'WALKING_CYCLING';
  title: string;
  corridorCode: string;
  corridorName: string;
  statusBadge: DataStatusBadge;
  statusTimestamp: string;
  dataIntegrityNote: string;
  straightLineDistanceKm: number;
  roadDistanceKm: number;
  transitDistanceKm?: number;
  durationMins: number;
  trafficCondition: string;
  fareInr: number;
  fareRangeInr: [number, number];
  fareType: string;
  transfers: number;
  interchange?: string | null;
  stepFree: boolean;
  co2EmissionKg: number;
  co2SavedVsCarKg: number;
  frequencyMins?: number;
  operatingHours?: string;
  steps: RouteStep[];
}

export interface RoutePlanResponse {
  origin: CoordinatesPoint;
  destination: CoordinatesPoint;
  filter: string;
  stepFreeOnly: boolean;
  distanceMetrics: {
    straightLineDistanceKm: number;
    roadDistanceKm: number;
    osrmDurationMins: number;
    geometrySource: string;
    isFallback: boolean;
  };
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
  googleMapsUrl: string;
  routeCount: number;
  routes: RouteOption[];
  generatedAt: string;
}

export interface CorridorStop {
  seq: number;
  name: string;
  lat: number;
  lng: number;
}

export interface Corridor {
  id: string;
  code: string;
  name: string;
  operatorCode: string;
  serviceType: string;
  originName: string;
  destinationName: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  stops: CorridorStop[];
  fareMin: number;
  fareMax: number;
  frequencyMins?: number | null;
  operatingHours?: string | null;
  distanceKm?: number | null;
  isPreset: boolean;
  stepFree: boolean;
  statusBadge: DataStatusBadge;
}

export interface TransportOperator {
  id: string;
  code: string;
  name: string;
  shortName: string;
  classification: 'GOVERNMENT' | 'PUBLIC_UTILITY' | 'PRIVATE_AGGREGATOR';
  helpline?: string | null;
  emergencyPhone?: string | null;
  website?: string | null;
  fareStructure: Record<string, string>;
  corridorsNote?: string | null;
  description: string;
}

export interface VehicleTelemetry {
  id: string;
  registrationNumber: string;
  operatorCode: string;
  corridorCode: string;
  vehicleType: string;
  direction: string;
  currentLat: number | null;
  currentLng: number | null;
  speedKmh: number | null;
  nextStop: string | null;
  etaMinutes: number | null;
  gpsStatus: DataStatusBadge;
  isStepFree: boolean;
  occupancy: string | null;
  sourceNote: string | null;
  lastUpdatedAt: string;
}

export interface EcoModeComparison {
  mode: string;
  label: string;
  factorKgPerPkm: number;
  co2Kg: number;
  savedVsCarKg: number;
  treesEquivalentYear: number;
}

export interface EcoCompareResponse {
  distanceKm: number;
  carBaselineKg: number;
  modes: EcoModeComparison[];
}

export interface HealthResponse {
  status: string;
  service: string;
  database: string;
  latencyMs: number;
  timestamp: string;
}

export interface VoiceParseResponse {
  intent: string;
  targetCategory?: string;
  filterPreference?: string | null;
  originQuery?: string | null;
  destinationQuery?: string | null;
  originCandidates?: PlaceResult[];
  destinationCandidates?: PlaceResult[];
  rawQuery: string;
}
