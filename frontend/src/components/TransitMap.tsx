import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { fetchNearbyPlaces } from '../services/api';
import type { CoordinatesPoint, NearbyPlace, RouteOption, RoutePlanResponse } from '../types/transit';

interface TransitMapProps {
  origin: CoordinatesPoint | null;
  destination: CoordinatesPoint | null;
  routePlan: RoutePlanResponse | null;
  selectedRoute: RouteOption | null;
  pickMode: 'origin' | 'destination' | null;
  onMapPick: (lat: number, lng: number) => void;
  tall?: boolean;
}

const OSM_STANDARD_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const CARTO_VOYAGER_TILES =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

export const TransitMap: React.FC<TransitMapProps> = ({
  origin,
  destination,
  routePlan,
  selectedRoute,
  pickMode,
  onMapPick,
  tall = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);

  const [layerFilter, setLayerFilter] = useState<'ALL' | 'METRO' | 'BMTC'>('ALL');
  const [nearbyStops, setNearbyStops] = useState<NearbyPlace[]>([]);
  const [tileProvider, setTileProvider] = useState<'osm' | 'voyager'>('osm');

  pickModeRef.current = pickMode;
  onMapPickRef.current = onMapPick;

  useEffect(() => {
    const centerLat = origin?.lat ?? 12.9716;
    const centerLng = origin?.lng ?? 77.5946;
    fetchNearbyPlaces(centerLat, centerLng, { radiusKm: 8, limit: 24 })
      .then(setNearbyStops)
      .catch(() => {});
  }, [origin?.lat, origin?.lng]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [12.9716, 77.5946],
      zoom: 12,
      zoomControl: true,
    });

    // Use OpenStreetMap standard tiles by default (clean roads/landmarks, zero API-key watermark)
    const osmLayer = L.tileLayer(OSM_STANDARD_TILES, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    let switchedToFallback = false;
    osmLayer.on('tileerror', () => {
      if (!switchedToFallback) {
        switchedToFallback = true;
        setTileProvider('voyager');
        map.removeLayer(osmLayer);
        L.tileLayer(CARTO_VOYAGER_TILES, {
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
          subdomains: 'abcd',
          maxZoom: 20,
        }).addTo(map);
      }
    });

    osmLayer.addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current) {
        onMapPickRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = L.latLngBounds([]);

    // Draw exact road route polyline returned by POST /api/routes/plan
    if (routePlan?.geometry?.coordinates?.length) {
      const latLngs: [number, number][] = routePlan.geometry.coordinates.map(([lng, lat]) => [
        lat,
        lng,
      ]);

      // High-contrast casing + primary road route
      L.polyline(latLngs, {
        color: '#111827',
        weight: 8,
        opacity: 0.78,
        lineJoin: 'round',
      }).addTo(group);

      L.polyline(latLngs, {
        color: routePlan.distanceMetrics.isFallback ? '#f59e0b' : '#2563eb',
        weight: 4.5,
        opacity: 0.95,
        dashArray: routePlan.distanceMetrics.isFallback ? '8, 8' : undefined,
        lineJoin: 'round',
      }).addTo(group);

      latLngs.forEach((pt) => bounds.extend(pt));
    }

    // Transit stop markers
    for (const stop of nearbyStops) {
      const isMetro = stop.category === 'METRO_STATION';
      const isBus = stop.category === 'BUS_STAND';
      if (layerFilter === 'METRO' && !isMetro) continue;
      if (layerFilter === 'BMTC' && !isBus) continue;
      if (!isMetro && !isBus && layerFilter !== 'ALL') continue;

      const bg = isMetro ? '#7c3aed' : isBus ? '#0284c7' : '#d97706';
      const letter = isMetro ? 'M' : isBus ? 'B' : 'R';
      const icon = L.divIcon({
        className: 'nammayana-stop-pin',
        html: `<div style="width:20px;height:20px;border-radius:6px;background:${bg};color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${letter}</div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      L.marker([stop.lat, stop.lng], { icon })
        .bindPopup(
          `<strong>${stop.name}</strong><br/>${stop.category.replace(/_/g, ' ')} · ${stop.distanceKm} km`
        )
        .addTo(group);
    }

    // Custom GREEN Pickup Marker
    if (origin) {
      const pickupIcon = L.divIcon({
        className: 'nammayana-pickup-marker',
        html: `<div style="display:flex;flex-direction:column;align-items:center;">
          <div style="padding:2px 6px;border-radius:9999px;background:#16a34a;color:#fff;font-size:10px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);white-space:nowrap;">PICKUP</div>
          <div style="width:14px;height:14px;margin-top:2px;border-radius:9999px;background:#16a34a;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>
        </div>`,
        iconSize: [54, 36],
        iconAnchor: [27, 29],
      });
      L.marker([origin.lat, origin.lng], { icon: pickupIcon })
        .bindPopup(`<strong>Pickup (Green)</strong><br/>${origin.name}<br/>${origin.lat.toFixed(5)}, ${origin.lng.toFixed(5)}`)
        .addTo(group);
      bounds.extend([origin.lat, origin.lng]);
    }

    // Custom RED Destination Marker
    if (destination) {
      const dropIcon = L.divIcon({
        className: 'nammayana-drop-marker',
        html: `<div style="display:flex;flex-direction:column;align-items:center;">
          <div style="padding:2px 6px;border-radius:9999px;background:#dc2626;color:#fff;font-size:10px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);white-space:nowrap;">DROP</div>
          <div style="width:14px;height:14px;margin-top:2px;border-radius:9999px;background:#dc2626;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>
        </div>`,
        iconSize: [48, 36],
        iconAnchor: [24, 29],
      });
      L.marker([destination.lat, destination.lng], { icon: dropIcon })
        .bindPopup(`<strong>Destination (Red)</strong><br/>${destination.name}<br/>${destination.lat.toFixed(5)}, ${destination.lng.toFixed(5)}`)
        .addTo(group);
      bounds.extend([destination.lat, destination.lng]);
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [52, 52], maxZoom: 15 });
    }
  }, [origin, destination, routePlan, nearbyStops, layerFilter]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] shadow-sm">
      <div
        ref={mapContainerRef}
        className={`w-full ${tall ? 'h-[calc(100dvh-230px)] min-h-[420px] sm:h-[620px]' : 'h-[300px] sm:h-[420px] lg:h-[500px]'} ${
          pickMode ? 'cursor-crosshair' : ''
        }`}
      />

      {/* Top-Left Transit Layer Filters */}
      <div className="absolute left-3 top-3 z-[400] flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur-xs">
        {(['ALL', 'METRO', 'BMTC'] as const).map((layer) => (
          <button
            key={layer}
            type="button"
            onClick={() => setLayerFilter(layer)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              layerFilter === layer
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {layer === 'ALL' ? 'All Stops' : layer === 'METRO' ? 'Metro' : 'BMTC'}
          </button>
        ))}
      </div>

      {/* Top-Right Tile Source Pill */}
      <div className="absolute right-3 top-3 z-[400] hidden rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-slate-700 shadow-xs sm:block">
        {tileProvider === 'voyager' ? 'CartoDB Voyager' : 'OpenStreetMap'}
      </div>

      {pickMode && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-[400] flex justify-center px-3">
          <div className="rounded-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
            Tap anywhere on map to set{' '}
            <span className="text-yellow-300 uppercase">
              {pickMode === 'origin' ? 'Pickup' : 'Destination'}
            </span>
          </div>
        </div>
      )}

      {/* Bottom Legend + Route Summary HUD */}
      <div className="absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-end justify-between gap-2">
        <div className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[10px] font-bold text-slate-800 shadow-md backdrop-blur-xs sm:flex">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-green-600" /> Pickup
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Drop
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-purple-600" /> Metro
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-600" /> BMTC
          </span>
        </div>

        {routePlan && (
          <div className="ml-auto flex-1 rounded-xl border border-slate-200 bg-white/95 p-3 text-slate-900 shadow-lg backdrop-blur-xs sm:max-w-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900">
                  {selectedRoute
                    ? `${selectedRoute.title} · ${selectedRoute.corridorCode}`
                    : 'Road Network Route'}
                </p>
                <p className="mt-0.5 text-xs text-slate-700">
                  <strong>{routePlan.distanceMetrics.roadDistanceKm} km</strong> road · Straight:{' '}
                  <strong>{routePlan.distanceMetrics.straightLineDistanceKm} km</strong>
                  {selectedRoute
                    ? ` · ${selectedRoute.durationMins} min · ${
                        selectedRoute.fareInr === 0 ? 'Free' : `₹${selectedRoute.fareInr}`
                      }`
                    : ` · ~${routePlan.distanceMetrics.osrmDurationMins} min`}
                </p>
                {routePlan.distanceMetrics.isFallback && (
                  <p className="mt-0.5 text-[10px] font-semibold text-amber-700">
                    Offline curvature fallback geometry (OSRM unreachable)
                  </p>
                )}
              </div>
              {selectedRoute && (
                <div className="rounded-lg bg-emerald-600 px-2.5 py-1 text-right text-white">
                  <p className="text-[9px] font-bold uppercase">CO₂ Saved</p>
                  <p className="text-xs font-extrabold">
                    {selectedRoute.co2SavedVsCarKg.toFixed(2)} kg
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
