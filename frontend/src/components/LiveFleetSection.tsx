import React, { useMemo, useState } from 'react';
import { Accessibility, AlertCircle, Clock, Radio, RefreshCw } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import type { VehicleTelemetry } from '../types/transit';

const FLEET_FILTERS = [
  { id: 'ALL', label: 'All Fleet', icon: '🛰️' },
  { id: 'BMTC', label: 'BMTC Buses', icon: '🚌' },
  { id: 'BMRCL', label: 'Namma Metro', icon: '🚇' },
  { id: 'SWR', label: 'SWR Rail', icon: '🚆' },
];

interface LiveFleetSectionProps {
  vehicles: VehicleTelemetry[];
  loading: boolean;
  onRefresh: () => void;
}

export const LiveFleetSection: React.FC<LiveFleetSectionProps> = ({
  vehicles,
  loading,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    if (filter === 'ALL') return vehicles;
    return vehicles.filter((v) => v.operatorCode === filter);
  }, [vehicles, filter]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--ny-accent-text)]">
              GOVERNMENT VEHICLE GPS TRACKING • Official Fleet Telemetry
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
              Authorized Public Vehicle GPS Feeds
            </h2>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ny-primary)] px-4 py-2 text-xs font-extrabold text-[var(--ny-primary-text)] shadow-2xs transition hover:bg-[var(--ny-primary-hover)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {FLEET_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filter === f.id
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

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Strict Zero-Fabrication Policy:</strong> Vehicles without an active transponder feed
          are explicitly marked as <em>Scheduled</em> or <em>Tracking Unavailable</em>. Coordinates,
          speeds, and ETAs are never simulated.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((v) => (
          <div
            key={v.id}
            className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-extrabold text-white">
                  {v.registrationNumber}
                </span>
                <span className="rounded-full bg-[var(--ny-surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--ny-text)]">
                  {v.operatorCode} · {v.corridorCode}
                </span>
                {v.isStepFree && (
                  <span title="Wheelchair accessible" className="text-emerald-600">
                    <Accessibility className="h-4 w-4" />
                  </span>
                )}
              </div>
              <StatusBadge badge={v.gpsStatus} />
            </div>

            <h3 className="mt-2.5 text-sm font-extrabold text-[var(--ny-text)]">{v.vehicleType}</h3>
            <p className="mt-0.5 text-xs text-[var(--ny-text-muted)]">Direction: {v.direction}</p>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[var(--ny-surface-muted)] p-2.5 text-xs">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[var(--ny-text-muted)]">Speed</p>
                <p className="font-bold text-[var(--ny-text)]">
                  {v.speedKmh !== null ? `${v.speedKmh} km/h` : 'N/A (No GPS)'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[var(--ny-text-muted)]">Next Stop</p>
                <p className="truncate font-bold text-[var(--ny-text)]">
                  {v.nextStop || 'Corridor Stop'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[var(--ny-text-muted)]">Est. Arrival</p>
                <p className="font-bold text-[var(--ny-text)]">
                  {v.etaMinutes !== null ? `${v.etaMinutes} min` : 'Timetable'}
                </p>
              </div>
            </div>

            {v.sourceNote && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[var(--ny-text-muted)]">
                <Radio className="h-3.5 w-3.5 shrink-0" />
                {v.sourceNote}
              </p>
            )}

            <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--ny-text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Updated: {new Date(v.lastUpdatedAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
