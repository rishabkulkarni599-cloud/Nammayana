import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  checkBackendHealth,
  fetchAllCorridors,
  fetchOperators,
  fetchPresetCorridors,
  fetchVehicles,
  planRoutes,
  reverseGeocode,
  submitCompletedTrip,
} from './services/api';
import { reverseGeocodeWithOsmFallback } from './services/locationSearch';
import { Navbar } from './components/Navbar';
import { TransitMap } from './components/TransitMap';
import { RoutePlanner } from './components/RoutePlanner';
import { TransportDirectory } from './components/TransportDirectory';
import { LiveFleetSection } from './components/LiveFleetSection';
import { EcoImpactHub, type LocalEcoStats } from './components/EcoImpactHub';
import { NearbyRadarSection } from './components/NearbyRadarSection';
import { BmtcLiveSection, NammaMetroSection, PrivateRidesSection } from './components/SpecializedModeViews';
import { SettingsModal, SosModal } from './components/Modals';
import { BENGALURU_HUBS } from './utils/i18n';
import { applyThemeToDocument, loadSavedTheme, type ThemeId } from './utils/themes';
import type {
  AppTab,
  CoordinatesPoint,
  Corridor,
  LanguageCode,
  NearbyPlace,
  RouteOption,
  RoutePlanResponse,
  TransportOperator,
  VehicleTelemetry,
} from './types/transit';

const ECO_STORAGE_KEY = 'nammayana_eco_stats_v1';
const CLIENT_ID_KEY = 'nammayana_client_id_v1';
const LANG_STORAGE_KEY = 'nammayana_lang_v1';

function getClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const id = `blr-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
    return id;
  } catch {
    return 'blr-guest';
  }
}

function loadEcoStats(): LocalEcoStats {
  try {
    const raw = localStorage.getItem(ECO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalEcoStats;
  } catch {
    // ignore storage parse failure
  }
  return { tripsTaken: 0, co2SavedKg: 0, moneySavedInr: 0 };
}

export function App() {
  const [clientId] = useState<string>(getClientId);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedHub, setSelectedHub] = useState<CoordinatesPoint>(BENGALURU_HUBS[0]);
  const [themeId, setThemeId] = useState<ThemeId>(loadSavedTheme);
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      return (localStorage.getItem(LANG_STORAGE_KEY) as LanguageCode) || 'en';
    } catch {
      return 'en';
    }
  });
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [mapEngine, setMapEngine] = useState<'LEAFLET_OSM' | 'GOOGLE_MAPS'>('LEAFLET_OSM');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  const [backendStatus, setBackendStatus] = useState<'waking' | 'online' | 'offline'>('waking');
  const [backendLatency, setBackendLatency] = useState<number | null>(null);

  const [presets, setPresets] = useState<Corridor[]>([]);
  const [allCorridors, setAllCorridors] = useState<Corridor[]>([]);
  const [operators, setOperators] = useState<TransportOperator[]>([]);
  const [vehicles, setVehicles] = useState<VehicleTelemetry[]>([]);
  const [fleetLoading, setFleetLoading] = useState(false);

  const [origin, setOrigin] = useState<CoordinatesPoint | null>(BENGALURU_HUBS[0]);
  const [destination, setDestination] = useState<CoordinatesPoint | null>(BENGALURU_HUBS[1]);
  const [filter, setFilter] = useState<string>('all');
  const [stepFreeOnly, setStepFreeOnly] = useState<boolean>(false);
  const [pickMode, setPickMode] = useState<'origin' | 'destination' | null>(null);

  const [planning, setPlanning] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [routePlan, setRoutePlan] = useState<RoutePlanResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const [ecoStats, setEcoStats] = useState<LocalEcoStats>(loadEcoStats);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    applyThemeToDocument(themeId);
  }, [themeId]);

  const handleChangeLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  };

  const wakeAndLoadMetadata = useCallback(async () => {
    setBackendStatus('waking');
    try {
      const health = await checkBackendHealth();
      setBackendStatus(health.status === 'ok' ? 'online' : 'offline');
      setBackendLatency(health.latencyMs);

      const [presetData, corridorData, operatorData, vehicleData] = await Promise.all([
        fetchPresetCorridors(),
        fetchAllCorridors(),
        fetchOperators(),
        fetchVehicles(),
      ]);
      setPresets(presetData);
      setAllCorridors(corridorData);
      setOperators(operatorData);
      setVehicles(vehicleData);
    } catch {
      setBackendStatus('offline');
    }
  }, []);

  useEffect(() => {
    wakeAndLoadMetadata();
  }, [wakeAndLoadMetadata]);

  const refreshFleet = async () => {
    setFleetLoading(true);
    try {
      const list = await fetchVehicles();
      setVehicles(list);
    } finally {
      setFleetLoading(false);
    }
  };

  const executePlan = useCallback(
    async (
      orig: CoordinatesPoint | null,
      dest: CoordinatesPoint | null,
      activeFilter: string,
      stepFree: boolean
    ) => {
      if (!orig || !dest) return;
      if (!Number.isFinite(orig.lat) || !Number.isFinite(orig.lng) || !Number.isFinite(dest.lat) || !Number.isFinite(dest.lng)) {
        setPlanError('Please select valid Bengaluru pickup and destination locations from suggestions.');
        return;
      }
      setPlanning(true);
      setPlanError(null);
      try {
        const res = await planRoutes({
          origin: orig,
          destination: dest,
          filter: activeFilter,
          stepFreeOnly: stepFree,
        });
        setRoutePlan(res);
        setSelectedRouteId(res.routes[0]?.id ?? null);
      } catch (err) {
        setPlanError(err instanceof Error ? err.message : 'Unable to plan route right now.');
      } finally {
        setPlanning(false);
      }
    },
    []
  );

  useEffect(() => {
    if (backendStatus === 'online' && !routePlan && origin && destination) {
      executePlan(origin, destination, filter, stepFreeOnly);
    }
  }, [backendStatus, routePlan, origin, destination, filter, stepFreeOnly, executePlan]);

  const handleSelectHub = (hub: CoordinatesPoint) => {
    setSelectedHub(hub);
    setOrigin(hub);
    if (destination) executePlan(hub, destination, filter, stepFreeOnly);
  };

  const handleFilterChange = (nextFilter: string) => {
    setFilter(nextFilter);
    if (origin && destination) {
      executePlan(origin, destination, nextFilter, stepFreeOnly);
    }
  };

  const handleStepFreeChange = (nextVal: boolean) => {
    setStepFreeOnly(nextVal);
    if (origin && destination) {
      executePlan(origin, destination, filter, nextVal);
    }
  };

  const handleSwap = () => {
    const prevOrigin = origin;
    const prevDest = destination;
    setOrigin(prevDest);
    setDestination(prevOrigin);
    if (prevDest && prevOrigin) {
      executePlan(prevDest, prevOrigin, filter, stepFreeOnly);
    }
  };

  const handleMapPick = async (lat: number, lng: number) => {
    if (!pickMode) return;
    const targetMode = pickMode;
    setPickMode(null);

    let point: CoordinatesPoint = {
      name: `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      lat,
      lng,
    };

    try {
      const rev = await reverseGeocodeWithOsmFallback(lat, lng, reverseGeocode);
      point = { name: rev.name, lat, lng, area: rev.area };
    } catch {
      // keep coordinate label fallback
    }

    if (targetMode === 'origin') {
      setOrigin(point);
      if (destination) executePlan(point, destination, filter, stepFreeOnly);
    } else {
      setDestination(point);
      if (origin) executePlan(origin, point, filter, stepFreeOnly);
    }
  };

  const handleSelectCorridor = (corridor: Corridor) => {
    const nextOrigin: CoordinatesPoint = {
      name: corridor.originName,
      lat: corridor.originLat,
      lng: corridor.originLng,
    };
    const nextDest: CoordinatesPoint = {
      name: corridor.destinationName,
      lat: corridor.destLat,
      lng: corridor.destLng,
    };
    setOrigin(nextOrigin);
    setDestination(nextDest);
    setActiveTab('home');
    executePlan(nextOrigin, nextDest, filter, stepFreeOnly);
  };

  const handlePlanFromNearby = (place: NearbyPlace) => {
    const nextOrigin: CoordinatesPoint = {
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      area: place.area,
    };
    setOrigin(nextOrigin);
    setActiveTab('home');
    if (destination) executePlan(nextOrigin, destination, filter, stepFreeOnly);
  };

  const handleCompleteTrip = (route: RouteOption) => {
    const estimatedCabFare = Math.round(60 + route.roadDistanceKm * 21);
    const savedInr = Math.max(0, estimatedCabFare - route.fareInr);
    const nextStats: LocalEcoStats = {
      tripsTaken: ecoStats.tripsTaken + 1,
      co2SavedKg: Number((ecoStats.co2SavedKg + route.co2SavedVsCarKg).toFixed(3)),
      moneySavedInr: Number((ecoStats.moneySavedInr + savedInr).toFixed(0)),
    };
    setEcoStats(nextStats);
    try {
      localStorage.setItem(ECO_STORAGE_KEY, JSON.stringify(nextStats));
    } catch {
      // ignore
    }

    if (origin && destination) {
      submitCompletedTrip({
        clientId,
        originName: origin.name,
        originLat: origin.lat,
        originLng: origin.lng,
        destName: destination.name,
        destLat: destination.lat,
        destLng: destination.lng,
        mode: route.mode,
        corridorCode: route.corridorCode,
        roadDistanceKm: route.roadDistanceKm,
        straightDistanceKm: route.straightLineDistanceKm,
        durationMins: route.durationMins,
        fareInr: route.fareInr,
        fareStatus: route.statusBadge,
      }).catch(() => {});
    }

    setToastMessage(
      `Trip logged! Saved ${route.co2SavedVsCarKg.toFixed(2)} kg CO₂ on ${route.title}.`
    );
    setTimeout(() => setToastMessage(null), 4000);
  };

  const selectedRoute = useMemo(
    () => routePlan?.routes.find((r) => r.id === selectedRouteId) ?? routePlan?.routes[0] ?? null,
    [routePlan, selectedRouteId]
  );

  return (
    <div
      className={`min-h-screen overflow-x-hidden bg-[var(--ny-bg)] pb-24 text-[var(--ny-text)] lg:pb-12 ${
        largeText ? 'text-[17px]' : ''
      }`}
    >
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        selectedHub={selectedHub}
        onSelectHub={handleSelectHub}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        voiceMuted={voiceMuted}
        onToggleVoice={() => setVoiceMuted((v) => !v)}
        themeId={themeId}
        onChangeTheme={setThemeId}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenSos={() => setSosOpen(true)}
        backendStatus={backendStatus}
        backendLatency={backendLatency}
        onRetryHealth={wakeAndLoadMetadata}
        presets={presets}
        onSelectCorridor={handleSelectCorridor}
      />

      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-zinc-900 px-4 py-2 text-xs font-bold text-[#FFD400] shadow-xl lg:bottom-6">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            {toastMessage}
          </span>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] px-3 pt-4 sm:px-5">
        {activeTab === 'home' && (
          <div className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
            <div className="order-2 min-w-0 lg:order-1">
              <RoutePlanner
                language={language}
                voiceMuted={voiceMuted}
                origin={origin}
                destination={destination}
                onOriginChange={setOrigin}
                onDestinationChange={setDestination}
                onSwap={handleSwap}
                filter={filter}
                onFilterChange={handleFilterChange}
                stepFreeOnly={stepFreeOnly}
                onStepFreeChange={handleStepFreeChange}
                pickMode={pickMode}
                onTogglePickMode={(m) => setPickMode((prev) => (prev === m ? null : m))}
                onPlan={() => executePlan(origin, destination, filter, stepFreeOnly)}
                loading={planning}
                error={planError}
                routePlan={routePlan}
                selectedRouteId={selectedRouteId}
                onSelectRoute={(r) => setSelectedRouteId(r.id)}
                onCompleteTrip={handleCompleteTrip}
                onOpenFullMap={() => setActiveTab('map')}
              />
            </div>

            <div className="order-1 min-w-0 space-y-4 lg:sticky lg:top-28 lg:order-2">
              <TransitMap
                origin={origin}
                destination={destination}
                routePlan={routePlan}
                selectedRoute={selectedRoute}
                pickMode={pickMode}
                onMapPick={handleMapPick}
              />
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <TransitMap
            origin={origin}
            destination={destination}
            routePlan={routePlan}
            selectedRoute={selectedRoute}
            pickMode={pickMode}
            onMapPick={handleMapPick}
            tall
          />
        )}

        {activeTab === 'transport' && (
          <TransportDirectory
            corridors={allCorridors}
            operators={operators}
            onSelectCorridor={handleSelectCorridor}
          />
        )}

        {activeTab === 'fleet' && (
          <LiveFleetSection
            vehicles={vehicles}
            loading={fleetLoading}
            onRefresh={refreshFleet}
          />
        )}

        {activeTab === 'environment' && (
          <EcoImpactHub
            initialDistanceKm={routePlan?.distanceMetrics.roadDistanceKm ?? 15}
            ecoStats={ecoStats}
          />
        )}

        {activeTab === 'nearby' && (
          <NearbyRadarSection
            center={origin || selectedHub}
            stepFreeOnly={stepFreeOnly}
            onPlanFromHere={handlePlanFromNearby}
          />
        )}

        {activeTab === 'bmtc' && (
          <BmtcLiveSection
            corridors={allCorridors}
            onSelectCorridor={handleSelectCorridor}
          />
        )}

        {activeTab === 'metro' && <NammaMetroSection />}

        {activeTab === 'rides' && (
          <PrivateRidesSection
            origin={origin}
            destination={destination}
            roadDistanceKm={routePlan?.distanceMetrics.roadDistanceKm ?? 12}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        mapEngine={mapEngine}
        onChangeMapEngine={setMapEngine}
        largeText={largeText}
        onToggleLargeText={() => setLargeText((v) => !v)}
        stepFreeOnly={stepFreeOnly}
        onToggleStepFree={() => setStepFreeOnly((v) => !v)}
      />

      <SosModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        currentCenter={origin || selectedHub}
        clientId={clientId}
      />
    </div>
  );
}

export default App;
