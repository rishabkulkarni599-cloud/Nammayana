import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Compass, LocateFixed, Minus, Plus } from 'lucide-react';

maplibregl.setWorkerUrl(workerUrl);
import { fetchNearbyPlaces } from '../services/api';
import type {
  CoordinatesPoint,
  NearbyPlace,
  RouteOption,
  RoutePlanResponse,
} from '../types/transit';

interface TransitMapProps {
  origin: CoordinatesPoint | null;
  destination: CoordinatesPoint | null;
  routePlan: RoutePlanResponse | null;
  selectedRoute: RouteOption | null;
  pickMode: 'origin' | 'destination' | null;
  onMapPick: (lat: number, lng: number) => void;
  tall?: boolean;
}

const OPENFREEMAP_LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const ROUTE_SOURCE_ID = 'nammayana-route-source';
const ROUTE_CASING_LAYER_ID = 'nammayana-route-casing';
const ROUTE_LINE_LAYER_ID = 'nammayana-route-line';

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
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);

  const [mapReady, setMapReady] = useState(false);
  const [is3D, setIs3D] = useState(true);
  const [layerFilter, setLayerFilter] = useState<'ALL' | 'METRO' | 'BMTC'>('ALL');
  const [nearbyStops, setNearbyStops] = useState<NearbyPlace[]>([]);

  pickModeRef.current = pickMode;
  onMapPickRef.current = onMapPick;

  useEffect(() => {
    const centerLat = origin?.lat ?? 12.9716;
    const centerLng = origin?.lng ?? 77.5946;
    fetchNearbyPlaces(centerLat, centerLng, { radiusKm: 8, limit: 20 })
      .then(setNearbyStops)
      .catch(() => {});
  }, [origin?.lat, origin?.lng]);

  // Initialize MapLibre GL 3D Map with OpenFreeMap Liberty style
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialLng = origin?.lng ?? 77.5946;
    const initialLat = origin?.lat ?? 12.9716;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: OPENFREEMAP_LIBERTY_STYLE,
      center: [initialLng, initialLat],
      zoom: 12.8,
      pitch: 48,
      bearing: -12,
      attributionControl: { compact: true },
    });

    map.on('load', () => {
      // Add 3D building extrusion layer if source exists
      const style = map.getStyle();
      const layers = style?.layers ?? [];
      const labelLayerId = layers.find(
        (l: maplibregl.LayerSpecification) =>
          l.type === 'symbol' &&
          (l.layout as Record<string, unknown> | undefined)?.['text-field']
      )?.id;

      if (map.getSource('openmaptiles') && !map.getLayer('nammayana-3d-buildings')) {
        map.addLayer(
          {
            id: 'nammayana-3d-buildings',
            source: 'openmaptiles',
            'source-layer': 'building',
            type: 'fill-extrusion',
            minzoom: 14,
            paint: {
              'fill-extrusion-color': '#e7dfc9',
              'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 12],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.85,
            },
          },
          labelLayerId
        );
      }

      setMapReady(true);
    });

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      if (pickModeRef.current) {
        onMapPickRef.current(e.lngLat.lat, e.lngLat.lng);
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render route GeoJSON line and custom HTML markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    // 1. Update route line
    const routeCoords = routePlan?.geometry?.coordinates ?? [];
    const routeGeoJson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features:
        routeCoords.length > 1
          ? [
              {
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: routeCoords,
                },
              },
            ]
          : [],
    };

    const existingSource = map.getSource(ROUTE_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (existingSource) {
      existingSource.setData(routeGeoJson);
    } else {
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: routeGeoJson,
      });

      map.addLayer({
        id: ROUTE_CASING_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#18132B',
          'line-width': 9,
          'line-opacity': 0.9,
        },
      });

      map.addLayer({
        id: ROUTE_LINE_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#2B50EC',
          'line-width': 5,
        },
      });
    }

    // 2. Clear previous markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds = new maplibregl.LngLatBounds();
    let hasBounds = false;

    routeCoords.forEach(([lng, lat]) => {
      bounds.extend([lng, lat]);
      hasBounds = true;
    });

    // 3. Nearby transit stop markers
    for (const stop of nearbyStops) {
      const isMetro = stop.category === 'METRO_STATION';
      const isBus = stop.category === 'BUS_STAND';
      if (layerFilter === 'METRO' && !isMetro) continue;
      if (layerFilter === 'BMTC' && !isBus) continue;

      const el = document.createElement('div');
      el.className = 'snap-pin-wrap';
      const emoji = isMetro ? '🚇' : isBus ? '🚌' : '📍';
      const bg = isMetro ? '#6D28D9' : isBus ? '#2B50EC' : '#FF5A36';
      el.innerHTML = `<div style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9999px;background:#ffffff;border:2px solid #18132B;box-shadow:2px 2px 0px #18132B;font-size:10px;font-weight:800;color:#18132B;white-space:nowrap;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:9999px;background:${bg};color:#fff;font-size:9px;">${emoji}</span>
        <span>${stop.name.split('(')[0].trim().slice(0, 18)}</span>
      </div>`;

      const popup = new maplibregl.Popup({ offset: 18 }).setHTML(
        `<div style="font-family:Inter,sans-serif;font-size:12px;color:#18132B;"><strong>${stop.name}</strong><br/><span style="color:#4E4765;">${stop.category.replace(/_/g, ' ')} · ${stop.distanceKm} km</span></div>`
      );

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([stop.lng, stop.lat])
        .setPopup(popup)
        .addTo(map);
      markersRef.current.push(marker);
    }

    // 4. Origin (Pickup) marker
    if (origin) {
      const el = document.createElement('div');
      el.className = 'snap-pin-wrap is-selected';
      el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
        <div style="padding:3px 10px;border-radius:9999px;background:#FFCC29;color:#18132B;font-size:10px;font-weight:800;border:2px solid #18132B;box-shadow:2px 2px 0px #18132B;white-space:nowrap;">🟢 START · ${origin.name.split('(')[0].trim().slice(0, 14)}</div>
        <div style="width:12px;height:12px;margin-top:3px;border-radius:9999px;background:#16a34a;border:2.5px solid #18132B;"></div>
      </div>`;
      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([origin.lng, origin.lat])
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([origin.lng, origin.lat]);
      hasBounds = true;
    }

    // 5. Destination (Drop) marker
    if (destination) {
      const el = document.createElement('div');
      el.className = 'snap-pin-wrap is-selected';
      el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;">
        <div style="padding:3px 10px;border-radius:9999px;background:#FF5A36;color:#ffffff;font-size:10px;font-weight:800;border:2px solid #18132B;box-shadow:2px 2px 0px #18132B;white-space:nowrap;">🏁 DROP · ${destination.name.split('(')[0].trim().slice(0, 14)}</div>
        <div style="width:12px;height:12px;margin-top:3px;border-radius:9999px;background:#dc2626;border:2.5px solid #18132B;"></div>
      </div>`;
      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([destination.lng, destination.lat]);
      hasBounds = true;
    }

    if (hasBounds) {
      map.fitBounds(bounds, {
        padding: { top: 72, bottom: 110, left: 48, right: 64 },
        maxZoom: 14.8,
        pitch: is3D ? 48 : 0,
        duration: 700,
      });
    }
  }, [mapReady, origin, destination, routePlan, nearbyStops, layerFilter, is3D]);

  const handleToggle3D = () => {
    const next = !is3D;
    setIs3D(next);
    mapRef.current?.easeTo({
      pitch: next ? 52 : 0,
      bearing: next ? -12 : 0,
      duration: 500,
    });
  };

  const handleResetNorth = () => {
    mapRef.current?.easeTo({ bearing: 0, duration: 400 });
  };

  const handleLocateMe = () => {
    if (origin && mapRef.current) {
      mapRef.current.flyTo({
        center: [origin.lng, origin.lat],
        zoom: 14.5,
        pitch: is3D ? 50 : 0,
        duration: 700,
      });
    }
  };

  return (
    <div className="snap-map-container relative">
      <div
        ref={mapContainerRef}
        className={`w-full ${
          tall ? 'h-[calc(100dvh-180px)] min-h-[460px]' : 'h-[360px] sm:h-[440px] lg:h-[520px]'
        } ${pickMode ? 'cursor-crosshair' : ''}`}
      />

      {/* Top-Left 3D Snap Map Pill + Filter Pills */}
      <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2">
        <div className="nb-btn inline-flex items-center gap-1.5 rounded-full bg-[#FFCC29] px-3 py-1 text-[11px] font-extrabold text-[#18132B]">
          <span>3D Snap Map</span>
          <span className="hidden opacity-75 sm:inline">· Drag to spin</span>
        </div>

        <div className="flex items-center gap-1 rounded-full border-2 border-[#18132B] bg-white/95 p-0.5 shadow-[2px_2px_0px_#18132B]">
          {(['ALL', 'METRO', 'BMTC'] as const).map((layer) => (
            <button
              key={layer}
              type="button"
              onClick={() => setLayerFilter(layer)}
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                layerFilter === layer
                  ? 'bg-[#18132B] text-[#FFCC29]'
                  : 'text-[#18132B] hover:bg-[#FFF3D1]'
              }`}
            >
              {layer === 'ALL' ? 'All' : layer === 'METRO' ? 'Metro' : 'BMTC'}
            </button>
          ))}
        </div>
      </div>

      {/* Top-Right Custom Map Controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          title="Zoom in"
          className="nb-btn flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#18132B]"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          title="Zoom out"
          className="nb-btn flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#18132B]"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleToggle3D}
          title="Toggle 3D / 2D"
          className={`nb-btn flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-extrabold ${
            is3D ? 'bg-[#2B50EC] text-white' : 'bg-white text-[#18132B]'
          }`}
        >
          {is3D ? '3D' : '2D'}
        </button>
        <button
          type="button"
          onClick={handleResetNorth}
          title="Reset north"
          className="nb-btn flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#18132B]"
        >
          <Compass className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleLocateMe}
          title="Focus start hub"
          className="nb-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFCC29] text-[#18132B]"
        >
          <LocateFixed className="h-4 w-4" />
        </button>
      </div>

      {pickMode && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-3">
          <div className="nb-card rounded-full bg-[#18132B] px-4 py-1.5 text-xs font-extrabold text-white">
            Tap map to set{' '}
            <span className="text-[#FFCC29] uppercase">
              {pickMode === 'origin' ? 'Start' : 'Drop'}
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Left Floating Route Summary Card */}
      {routePlan && (
        <div className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-6rem)] sm:max-w-sm">
          <div className="nb-card rounded-2xl bg-white/95 p-3 backdrop-blur-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display truncate text-xs font-extrabold text-[#18132B]">
                  {selectedRoute
                    ? `${selectedRoute.title} · ${selectedRoute.corridorCode}`
                    : 'Fastest Road Route'}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#4E4765]">
                  <strong className="text-[#18132B]">
                    {routePlan.distanceMetrics.roadDistanceKm} km
                  </strong>
                  {selectedRoute
                    ? ` · ${selectedRoute.durationMins} min · ${
                        selectedRoute.fareInr === 0 ? 'Free' : `₹${selectedRoute.fareInr}`
                      }`
                    : ` · ~${routePlan.distanceMetrics.osrmDurationMins} min`}
                </p>
              </div>
              {selectedRoute && (
                <div className="shrink-0 rounded-xl border-2 border-[#18132B] bg-[#16a34a] px-2.5 py-1 text-right text-white">
                  <p className="text-[9px] font-extrabold uppercase">CO₂ Saved</p>
                  <p className="text-xs font-extrabold">
                    {selectedRoute.co2SavedVsCarKg.toFixed(1)} kg
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
