import React, { useEffect, useState } from 'react';
import { Award, Leaf, Loader2, Sparkles, Trees } from 'lucide-react';
import { fetchEcoComparison } from '../services/api';
import type { EcoCompareResponse } from '../types/transit';

export interface LocalEcoStats {
  tripsTaken: number;
  co2SavedKg: number;
  moneySavedInr: number;
}

interface EcoImpactHubProps {
  initialDistanceKm?: number;
  ecoStats: LocalEcoStats;
}

const PRESET_DISTANCES = [
  { km: 1, label: '1 km (Local)' },
  { km: 15, label: '15 km (Central to ORR)' },
  { km: 30, label: '30 km (Majestic to E-City)' },
  { km: 45, label: '45 km (Majestic to Airport)' },
];

export const EcoImpactHub: React.FC<EcoImpactHubProps> = ({
  initialDistanceKm = 15,
  ecoStats,
}) => {
  const [distanceKm, setDistanceKm] = useState<number>(Math.max(1, Math.round(initialDistanceKm)));
  const [comparison, setComparison] = useState<EcoCompareResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDistanceKm(Math.max(1, Math.round(initialDistanceKm)));
  }, [initialDistanceKm]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetchEcoComparison(distanceKm);
        if (active) setComparison(res);
      } catch {
        // ignore transient errors
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [distanceKm]);

  const maxCo2 = comparison?.carBaselineKg || 1;
  const treesEq = (ecoStats.co2SavedKg / 21.77).toFixed(2);
  const ecoScore = Math.round(450 + ecoStats.tripsTaken * 25 + ecoStats.co2SavedKg * 12);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700">
              CO₂ EMISSIONS &amp; ENVIRONMENT COMPARISON • Bengaluru Green Mobility Hub
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
              Compare Travel Emissions &amp; Carbon Footprint
            </h2>
          </div>

          <div className="rounded-2xl bg-[var(--ny-primary)] px-4 py-2.5 text-right text-[var(--ny-primary-text)] shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">
              Bengaluru Eco Score
            </p>
            <p className="text-2xl font-extrabold">{ecoScore}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESET_DISTANCES.map((p) => (
              <button
                key={p.km}
                type="button"
                onClick={() => setDistanceKm(p.km)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  distanceKm === p.km
                    ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)]'
                    : 'border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] text-[var(--ny-text)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {comparison && (
            <span className="rounded-full bg-[var(--ny-surface-muted)] px-3 py-1 text-xs font-bold text-[var(--ny-text)]">
              Car Baseline: {comparison.carBaselineKg.toFixed(2)} kg CO₂
            </span>
          )}
        </div>
      </div>

      {/* Personal Eco KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-[var(--ny-primary)] p-4 text-[var(--ny-primary-text)] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">CO₂ Avoided</span>
            <Leaf className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{ecoStats.co2SavedKg.toFixed(2)} kg</p>
          <p className="mt-0.5 text-[11px] opacity-80">vs single-occupant car</p>
        </div>

        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[var(--ny-text-muted)]">
            <span className="text-xs font-semibold">Trips Logged</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[var(--ny-text)]">{ecoStats.tripsTaken}</p>
          <p className="mt-0.5 text-[11px] text-[var(--ny-text-muted)]">Bengaluru smart trips</p>
        </div>

        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[var(--ny-text-muted)]">
            <span className="text-xs font-semibold">Est. ₹ Saved</span>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[var(--ny-text)]">
            ₹{Math.round(ecoStats.moneySavedInr)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--ny-text-muted)]">vs typical cab fare</p>
        </div>

        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[var(--ny-text-muted)]">
            <span className="text-xs font-semibold">Trees Equiv.</span>
            <Trees className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[var(--ny-text)]">{treesEq}</p>
          <p className="mt-0.5 text-[11px] text-[var(--ny-text-muted)]">annual absorption</p>
        </div>
      </div>

      {/* Interactive Slider + Comparison Bars */}
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[var(--ny-text)]">
              Dynamic Environmental Impact Comparison
            </h3>
            <p className="text-xs text-[var(--ny-text-muted)]">
              Live calculation across Bengaluru transport modes
            </p>
          </div>
          <div className="rounded-xl bg-[var(--ny-surface-muted)] px-3 py-1.5">
            <span className="text-xs font-semibold text-[var(--ny-text-muted)]">Distance: </span>
            <span className="text-sm font-extrabold text-[var(--ny-text)]">{distanceKm} km</span>
          </div>
        </div>

        <div className="mt-4">
          <input
            type="range"
            min={1}
            max={50}
            value={distanceKm}
            onChange={(e) => setDistanceKm(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[var(--ny-surface-muted)] accent-[var(--ny-accent)]"
          />
        </div>

        {loading && !comparison ? (
          <div className="flex items-center justify-center py-8 text-xs text-[var(--ny-text-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Calculating emissions...
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {comparison?.modes.map((item) => {
              const pct = Math.min(100, Math.round((item.co2Kg / maxCo2) * 100));
              const isZero = item.co2Kg === 0;
              const isCar = item.mode === 'CAB';

              return (
                <div key={item.mode} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--ny-text)]">{item.label}</span>
                    <div className="flex items-center gap-3">
                      {!isCar && (
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Saves {item.savedVsCarKg.toFixed(2)} kg
                        </span>
                      )}
                      <span
                        className={`w-24 text-right font-extrabold ${
                          isZero
                            ? 'text-emerald-600'
                            : isCar
                              ? 'text-red-600'
                              : 'text-[var(--ny-text)]'
                        }`}
                      >
                        {item.co2Kg.toFixed(2)} kg CO₂
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--ny-surface-muted)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isZero
                          ? 'bg-emerald-500'
                          : isCar
                            ? 'bg-red-500'
                            : item.mode === 'METRO' || item.mode === 'SUBURBAN_RAIL'
                              ? 'bg-purple-600'
                              : item.mode.includes('BMTC')
                                ? 'bg-sky-500'
                                : 'bg-amber-500'
                      }`}
                      style={{ width: `${isZero ? 5 : Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
