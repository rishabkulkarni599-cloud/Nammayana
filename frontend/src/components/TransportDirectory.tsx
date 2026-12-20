import React, { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Phone, Search, ShieldCheck } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import type { Corridor, TransportOperator } from '../types/transit';

const TRANSPORT_FILTERS = [
  { id: 'ALL', label: 'All Services', icon: '🏛️' },
  { id: 'BMTC', label: 'BMTC City Buses', icon: '🚌' },
  { id: 'BMRCL', label: 'Namma Metro', icon: '🚇' },
  { id: 'KSRTC', label: 'KSRTC State Buses', icon: '🛣️' },
  { id: 'SWR', label: 'Suburban Railway', icon: '🚆' },
];

interface TransportDirectoryProps {
  corridors: Corridor[];
  operators: TransportOperator[];
  onSelectCorridor: (corridor: Corridor) => void;
}

export const TransportDirectory: React.FC<TransportDirectoryProps> = ({
  corridors,
  operators,
  onSelectCorridor,
}) => {
  const [category, setCategory] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');

  const filteredCorridors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return corridors.filter((c) => {
      if (category !== 'ALL' && c.operatorCode !== category) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.originName.toLowerCase().includes(q) ||
        c.destinationName.toLowerCase().includes(q)
      );
    });
  }, [corridors, category, search]);

  const filteredOperators = useMemo(() => {
    const q = search.trim().toLowerCase();
    return operators.filter((op) => {
      if (category !== 'ALL' && op.code !== category) return false;
      if (!q) return true;
      return (
        op.name.toLowerCase().includes(q) ||
        op.code.toLowerCase().includes(q) ||
        op.description.toLowerCase().includes(q)
      );
    });
  }, [operators, category, search]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--ny-accent-text)]">
              GOVERNMENT TRANSPORT • Official Karnataka Public Systems
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
              Bengaluru Public &amp; State Transport Directory
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ny-border)] bg-[var(--ny-accent-soft)] px-3 py-1 text-xs font-bold text-[var(--ny-accent-text)]">
            <ShieldCheck className="h-4 w-4" />
            Verified State &amp; Utility Data
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TRANSPORT_FILTERS.map((f) => {
              const active = category === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategory(f.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)] shadow-2xs'
                      : 'border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] text-[var(--ny-text)] hover:opacity-85'
                  }`}
                >
                  <span>{f.icon}</span>
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ny-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 500-D, KIA-9, Metro..."
              className="w-full rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] py-2 pl-9 pr-3 text-xs font-medium text-[var(--ny-text)] outline-none"
            />
          </div>
        </div>
      </div>

      {filteredCorridors.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[var(--ny-text-muted)]">
            Official Transit Corridors ({filteredCorridors.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredCorridors.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs transition hover:shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[var(--ny-primary)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--ny-primary-text)]">
                        {c.code}
                      </span>
                      <span className="rounded-full bg-[var(--ny-surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--ny-text-muted)]">
                        {c.operatorCode}
                      </span>
                    </div>
                    <StatusBadge badge={c.statusBadge} />
                  </div>

                  <h4 className="mt-2.5 text-sm font-extrabold text-[var(--ny-text)]">{c.name}</h4>
                  <p className="mt-1 text-xs text-[var(--ny-text-muted)]">
                    <strong>Key Corridor:</strong>{' '}
                    {Array.isArray(c.stops)
                      ? c.stops.map((s) => s.name).join(' → ')
                      : `${c.originName} → ${c.destinationName}`}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ny-border)] pt-3 text-xs">
                  <div>
                    <p className="font-bold text-[var(--ny-text)]">
                      Fare: ₹{c.fareMin}–₹{c.fareMax} · Every {c.frequencyMins ?? '--'} min
                    </p>
                    <p className="text-[11px] text-[var(--ny-text-muted)]">
                      {c.operatingHours || 'Daily Service'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCorridor(c)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[var(--ny-primary)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--ny-primary-text)] hover:bg-[var(--ny-primary-hover)]"
                  >
                    Plan Corridor <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[var(--ny-text-muted)]">
          State, Public Utility &amp; Mobility Operators ({filteredOperators.length})
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {filteredOperators.map((op) => {
            const isGov = op.classification === 'GOVERNMENT' || op.classification === 'PUBLIC_UTILITY';
            return (
              <div
                key={op.id}
                className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      isGov
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {op.classification.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] font-bold text-white">
                    {op.code}
                  </span>
                </div>

                <h4 className="mt-2 text-sm font-extrabold text-[var(--ny-text)]">{op.name}</h4>
                <p className="mt-1 text-xs text-[var(--ny-text-muted)]">{op.description}</p>
                {op.corridorsNote && (
                  <p className="mt-1.5 text-[11px] text-[var(--ny-text-muted)]">{op.corridorsNote}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ny-border)] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--ny-text)]">
                    <Phone className="h-3.5 w-3.5" />
                    {op.helpline || 'In-App Support'}
                  </span>
                  <div className="flex items-center gap-2">
                    {op.emergencyPhone && (
                      <span className="rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                        SOS: {op.emergencyPhone}
                      </span>
                    )}
                    {op.website && (
                      <a
                        href={op.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-[var(--ny-text)] underline"
                      >
                        Portal <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
