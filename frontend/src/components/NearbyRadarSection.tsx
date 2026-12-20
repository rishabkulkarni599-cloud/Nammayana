import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2, MapPin, Navigation } from 'lucide-react';
import { fetchNearbyPlaces } from '../services/api';
import type { CoordinatesPoint, NearbyPlace } from '../types/transit';

const NEARBY_FILTERS = [
  { id: 'ALL', label: 'All Nearby', icon: '📍' },
  { id: 'BUS_STAND', label: 'BMTC Bus Stops', icon: '🚌' },
  { id: 'METRO_STATION', label: 'Metro Stations', icon: '🚇' },
  { id: 'RAILWAY_STATION', label: 'Railway Stations', icon: '🚆' },
  { id: 'AUTO_STAND', label: 'Auto Stands', icon: '🛺' },
  { id: 'PARKING', label: 'Park & Ride', icon: '🅿️' },
  { id: 'BICYCLE_DOCK', label: 'Bike Share', icon: '🚲' },
];

interface NearbyRadarSectionProps {
  center: CoordinatesPoint;
  stepFreeOnly: boolean;
  onPlanFromHere: (place: NearbyPlace) => void;
}

export const NearbyRadarSection: React.FC<NearbyRadarSectionProps> = ({
  center,
  stepFreeOnly,
  onPlanFromHere,
}) => {
  const [category, setCategory] = useState<string>('ALL');
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchNearbyPlaces(center.lat, center.lng, {
      category: category === 'ALL' ? undefined : category,
      radiusKm: 18,
      limit: 24,
      stepFreeOnly,
    })
      .then((list) => {
        if (active) setPlaces(list);
      })
      .catch(() => {
        if (active) setPlaces([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [center.lat, center.lng, category, stepFreeOnly]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--ny-accent-text)]">
              NEARBY TRANSPORT • Sorted by distance from {center.name}
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
              Nearby Transport Facilities Radar
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--ny-text)]">
            <MapPin className="h-3.5 w-3.5" />
            Lat: {center.lat.toFixed(4)}, Lng: {center.lng.toFixed(4)}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {NEARBY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategory(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                category === f.id
                  ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)] shadow-2xs'
                  : 'border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] text-[var(--ny-text)]'
              }`}
            >
              <span>{f.icon}</span>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] py-12 text-xs text-[var(--ny-text-muted)]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Scanning nearby Bengaluru transit facilities...
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-8 text-center text-sm text-[var(--ny-text-muted)]">
          No nearby facilities found in this category within 18 km.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {places.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs transition hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[var(--ny-accent-soft)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--ny-accent-text)]">
                      {p.category.replace(/_/g, ' ')}
                    </span>
                    {p.wheelchairAccessible && (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Step-Free
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 truncate text-sm font-extrabold text-[var(--ny-text)]">
                    {p.name}
                  </h3>
                  <p className="truncate text-xs text-[var(--ny-text-muted)]">{p.address}</p>

                  {p.facilities && p.facilities.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.facilities.slice(0, 4).map((fac) => (
                        <span
                          key={fac}
                          className="rounded-md bg-[var(--ny-surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--ny-text-muted)]"
                        >
                          {fac}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-[var(--ny-text)]">
                    {p.distanceKm < 1
                      ? `${Math.round(p.distanceKm * 1000)} m`
                      : `${p.distanceKm.toFixed(1)} km`}
                  </p>
                  <p className="text-[11px] text-[var(--ny-text-muted)]">~{p.estimatedWalkMins} min walk</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end border-t border-[var(--ny-border)] pt-2.5">
                <button
                  type="button"
                  onClick={() => onPlanFromHere(p)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--ny-primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--ny-primary-text)] hover:bg-[var(--ny-primary-hover)]"
                >
                  <Navigation className="h-3 w-3" />
                  Plan from here <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
