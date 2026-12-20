import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Bus,
  Crosshair,
  GraduationCap,
  Loader2,
  MapPin,
  Navigation,
  Plane,
  Search,
  ShoppingBag,
  Stethoscope,
  TrainFront,
  X,
} from 'lucide-react';
import { reverseGeocode } from '../services/api';
import {
  reverseGeocodeWithOsmFallback,
  searchBengaluruSmart,
} from '../services/locationSearch';
import type { CoordinatesPoint, PlaceResult } from '../types/transit';

interface LocationSearchInputProps {
  label: string;
  placeholder: string;
  value: CoordinatesPoint | null;
  onSelect: (point: CoordinatesPoint | null) => void;
  onRequestMapPick?: () => void;
  isPickingOnMap?: boolean;
  accentColor?: 'pickup' | 'drop';
  showGpsButton?: boolean;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case 'BUS_STAND':
      return <Bus className="h-4 w-4 text-sky-600" />;
    case 'METRO_STATION':
    case 'RAILWAY_STATION':
      return <TrainFront className="h-4 w-4 text-purple-600" />;
    case 'AIRPORT':
      return <Plane className="h-4 w-4 text-indigo-600" />;
    case 'HOSPITAL':
      return <Stethoscope className="h-4 w-4 text-rose-600" />;
    case 'COLLEGE':
      return <GraduationCap className="h-4 w-4 text-amber-600" />;
    case 'MALL':
      return <ShoppingBag className="h-4 w-4 text-pink-600" />;
    case 'IT_PARK':
      return <Building2 className="h-4 w-4 text-teal-600" />;
    case 'STREET_ROAD':
      return <Navigation className="h-4 w-4 text-slate-600" />;
    default:
      return <MapPin className="h-4 w-4 text-emerald-600" />;
  }
}

export const LocationSearchInput: React.FC<LocationSearchInputProps> = ({
  label,
  placeholder,
  value,
  onSelect,
  onRequestMapPick,
  isPickingOnMap = false,
  accentColor = 'pickup',
  showGpsButton = false,
}) => {
  const [query, setQuery] = useState(value?.name || '');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value?.name || '');
  }, [value?.name]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setSearchError(null);
      try {
        const list = await searchBengaluruSmart(query, controller.signal);
        if (!controller.signal.aborted) {
          setResults(list);
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setSearchError('Unable to fetch suggestions right now. Please try again.');
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const handleUseCurrentLocation = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const rev = await reverseGeocodeWithOsmFallback(latitude, longitude, reverseGeocode);
          const displayName = rev.name || rev.area || 'Detected GPS Location';
          onSelect({
            name: displayName,
            lat: latitude,
            lng: longitude,
            area: rev.area,
          });
          setQuery(displayName);
          setOpen(false);
        } catch {
          const fallbackName = `GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
          onSelect({
            name: fallbackName,
            lat: latitude,
            lng: longitude,
          });
          setQuery(fallbackName);
          setOpen(false);
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission denied. Please enable GPS access or search manually.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('GPS position unavailable right now. Please search your locality manually.');
        } else if (err.code === err.TIMEOUT) {
          setGpsError('GPS request timed out. Try again or type your Bengaluru locality.');
        } else {
          setGpsError('Unable to detect GPS location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const dotColor = accentColor === 'pickup' ? 'bg-green-600' : 'bg-red-600';

  return (
    <div ref={containerRef} className="relative">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--ny-text-muted)]">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
          {label}
        </label>

        <div className="flex items-center gap-1.5">
          {showGpsButton && (
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="inline-flex items-center gap-1 rounded-lg border border-green-600/30 bg-green-50 px-2.5 py-1 text-[11px] font-bold text-green-800 transition hover:bg-green-100 disabled:opacity-60 dark:bg-green-950/50 dark:text-green-300"
            >
              {locating ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Detecting...
                </>
              ) : (
                <>
                  <Crosshair className="h-3 w-3" />
                  Use Current Location
                </>
              )}
            </button>
          )}

          {onRequestMapPick && (
            <button
              type="button"
              onClick={onRequestMapPick}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                isPickingOnMap
                  ? 'border-[var(--ny-primary)] bg-[var(--ny-primary)] text-[var(--ny-primary-text)]'
                  : 'border-[var(--ny-border)] bg-[var(--ny-surface-muted)] text-[var(--ny-text)] hover:opacity-80'
              }`}
            >
              <MapPin className="h-3 w-3" />
              {isPickingOnMap ? 'Tap map...' : 'Pick on Map'}
            </button>
          )}
        </div>
      </div>

      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--ny-text-muted)]" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setOpen(true);
            // Clear stored coordinates when user edits text manually so we never route on stale coords
            if (value) onSelect(null);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface)] py-3 pl-10 pr-9 text-sm font-medium text-[var(--ny-text)] shadow-2xs outline-none transition focus:border-[var(--ny-accent)] focus:ring-2 focus:ring-[var(--ny-primary)]/40"
        />
        {query && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setQuery('');
              onSelect(null);
              setOpen(true);
            }}
            className="absolute right-2.5 rounded-full p-1 text-[var(--ny-text-muted)] hover:bg-[var(--ny-surface-muted)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Stored Exact Coordinates Indicator */}
      {value && (
        <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[var(--ny-text-muted)]">
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${dotColor}`} />
          <span>
            Locked: {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
            {value.area ? ` · ${value.area}` : ''}
          </span>
        </p>
      )}

      {/* GPS Permission / Error Feedback */}
      {gpsError && (
        <p className="mt-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700">
          {gpsError}
        </p>
      )}

      {/* Autocomplete Suggestions Dropdown */}
      {open && (
        <div className="absolute z-40 mt-1.5 max-h-72 w-full overflow-y-auto rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] shadow-xl">
          {loading ? (
            <div className="flex items-center gap-2 px-4 py-3.5 text-xs font-medium text-[var(--ny-text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--ny-accent)]" />
              Searching Bengaluru localities, streets &amp; transit hubs...
            </div>
          ) : searchError ? (
            <div className="px-4 py-3 text-xs font-medium text-red-600">{searchError}</div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-xs text-[var(--ny-text-muted)]">
              No exact match for &ldquo;{query}&rdquo;. Try adding a nearby landmark (e.g. Jayanagar, BTM 2nd Stage, HSR Layout, Silk Board).
            </div>
          ) : (
            <ul className="divide-y divide-[var(--ny-border)]">
              {results.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect({
                        name: place.name,
                        lat: place.lat,
                        lng: place.lng,
                        area: place.area,
                      });
                      setQuery(place.name);
                      setOpen(false);
                    }}
                    className="flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition hover:bg-[var(--ny-surface-muted)]"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--ny-surface-muted)]">
                      {getCategoryIcon(place.category)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[var(--ny-text)]">
                          {place.name}
                        </p>
                        <span className="shrink-0 rounded-md bg-[var(--ny-accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ny-accent-text)]">
                          {place.area || place.category.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--ny-text-muted)]">
                        {place.address}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
