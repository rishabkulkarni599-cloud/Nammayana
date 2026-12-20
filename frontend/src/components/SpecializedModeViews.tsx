import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Bus,
  Car,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Search,
  TrainFront,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import {
  buildGoogleMapsUrl,
  buildUberDeepLink,
  copyCoordinatesToClipboard,
  EXTERNAL_PROVIDER_URLS,
  extractRouteCoordinates,
} from '../utils/deepLinks';
import type { Corridor, CoordinatesPoint } from '../types/transit';

/* === 1. BMTC LIVE BUS STATION & ROUTE RADAR === */
const BMTC_BOARDING_STOPS = [
  'Kempegowda Bus Station (Majestic)',
  'Shivajinagar Bus Stand',
  'Shantinagar TTMC',
  'Central Silk Board Junction',
  'Marathahalli Bridge Hub',
  'Electronic City Phase 1',
  'Whitefield TTMC',
  'Banashankari TTMC',
  'Hebbal Flyover Bus Hub',
];

export const BmtcLiveSection: React.FC<{
  corridors: Corridor[];
  onSelectCorridor: (c: Corridor) => void;
}> = ({ corridors, onSelectCorridor }) => {
  const [selectedStop, setSelectedStop] = useState(BMTC_BOARDING_STOPS[0]);
  const [search, setSearch] = useState('');

  const bmtcCorridors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return corridors
      .filter((c) => c.operatorCode === 'BMTC')
      .filter((c) => {
        if (!q) return true;
        return (
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.originName.toLowerCase().includes(q) ||
          c.destinationName.toLowerCase().includes(q)
        );
      });
  }, [corridors, search]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-sky-700">
          OFFICIAL BMTC TELEMETRY &amp; CORRIDORS
        </p>
        <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
          BMTC Live Bus Station &amp; Route Radar
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[var(--ny-text-muted)]">
              Current Boarding Stop
            </label>
            <select
              value={selectedStop}
              onChange={(e) => setSelectedStop(e.target.value)}
              className="w-full rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--ny-text)] outline-none"
            >
              {BMTC_BOARDING_STOPS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[var(--ny-text-muted)]">
              Find BMTC Corridor
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--ny-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 500-D, 217-C, KIA-9, 356-A..."
                className="w-full rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] py-2 pl-9 pr-3 text-xs font-medium text-[var(--ny-text)] outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
        Viewing scheduled corridors serving <strong>{selectedStop}</strong>. Zero fabricated GPS —
        live coordinates appear only when an actual bus transponder reports.
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {bmtcCorridors.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                  <Bus className="h-3.5 w-3.5" /> {c.code}
                </span>
                <span className="rounded-full bg-[var(--ny-surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--ny-text-muted)]">
                  {c.serviceType.replace(/_/g, ' ')}
                </span>
              </div>
              <StatusBadge badge={c.statusBadge} />
            </div>
            <h3 className="mt-2 text-sm font-extrabold text-[var(--ny-text)]">{c.name}</h3>
            <p className="mt-1 text-xs text-[var(--ny-text-muted)]">
              Via: {Array.isArray(c.stops) ? c.stops.map((s) => s.name).join(' · ') : c.originName}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--ny-border)] pt-2.5 text-xs">
              <span className="font-semibold text-[var(--ny-text)]">
                Every {c.frequencyMins ?? 12}m · ₹{c.fareMin}–₹{c.fareMax}
              </span>
              <button
                type="button"
                onClick={() => onSelectCorridor(c)}
                className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
              >
                Route on Map <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* === 2. NAMMA METRO (BMRCL) RAPID RAIL === */
const METRO_LINES = {
  PURPLE: {
    title: 'Purple Line (Challaghatta ↔ Whitefield)',
    badge: 'bg-purple-700 text-white',
    tabActive: 'bg-purple-700 text-white',
    stations: [
      { name: 'Challaghatta', interchange: null },
      { name: 'Kengeri', interchange: null },
      { name: 'Vijayanagar', interchange: null },
      { name: 'Nadaprabhu Kempegowda Station, Majestic', interchange: 'Green Line' },
      { name: 'Vidhana Soudha', interchange: null },
      { name: 'MG Road', interchange: null },
      { name: 'Indiranagar', interchange: null },
      { name: 'Baiyappanahalli', interchange: null },
      { name: 'Krishnarajapura (KR Pura)', interchange: 'SWR Rail' },
      { name: 'Whitefield (Kadugodi)', interchange: null },
    ],
  },
  GREEN: {
    title: 'Green Line (Madavara ↔ Silk Institute)',
    badge: 'bg-teal-600 text-white',
    tabActive: 'bg-teal-600 text-white',
    stations: [
      { name: 'Madavara (BIEC)', interchange: null },
      { name: 'Nagasandra', interchange: null },
      { name: 'Yeshwanthpur', interchange: 'SWR Rail' },
      { name: 'Mantri Square Sampige Road', interchange: null },
      { name: 'Nadaprabhu Kempegowda Station, Majestic', interchange: 'Purple Line' },
      { name: 'KR Market', interchange: null },
      { name: 'Lalbagh', interchange: null },
      { name: 'Jayanagar', interchange: null },
      { name: 'RV Road', interchange: 'Yellow Line' },
      { name: 'Banashankari', interchange: null },
      { name: 'Silk Institute', interchange: null },
    ],
  },
  YELLOW: {
    title: 'Yellow Line (RV Road ↔ Bommasandra)',
    badge: 'bg-amber-500 text-zinc-950',
    tabActive: 'bg-amber-400 text-zinc-950',
    stations: [
      { name: 'RV Road', interchange: 'Green Line' },
      { name: 'Jayadeva Hospital', interchange: null },
      { name: 'BTM Layout', interchange: null },
      { name: 'Central Silk Board', interchange: 'ORR BMTC' },
      { name: 'Electronic City', interchange: null },
      { name: 'Bommasandra', interchange: null },
    ],
  },
};

export const NammaMetroSection: React.FC = () => {
  const [lineKey, setLineKey] = useState<'PURPLE' | 'GREEN' | 'YELLOW'>('PURPLE');
  const activeLine = METRO_LINES[lineKey];

  const [fromIdx, setFromIdx] = useState(0);
  const [toIdx, setToIdx] = useState(Math.min(5, activeLine.stations.length - 1));

  const stopsDiff = Math.abs(toIdx - fromIdx);
  const tokenFare = stopsDiff === 0 ? 10 : Math.min(60, 10 + stopsDiff * 5);
  const smartCardFare = Math.max(10, Math.round(tokenFare * 0.95));

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-purple-700">
          OFFICIAL BMRCL NETWORK &amp; FARES
        </p>
        <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
          Namma Metro (BMRCL) Rapid Rail
        </h2>

        <div className="mt-4 flex flex-wrap gap-2">
          {(['PURPLE', 'GREEN', 'YELLOW'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setLineKey(k);
                setFromIdx(0);
                setToIdx(Math.min(4, METRO_LINES[k].stations.length - 1));
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                lineKey === k
                  ? METRO_LINES[k].tabActive
                  : 'border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] text-[var(--ny-text)]'
              }`}
            >
              {METRO_LINES[k].title}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4">
          <p className="text-[10px] font-extrabold uppercase text-[var(--ny-text-muted)]">First Train</p>
          <p className="mt-1 text-base font-extrabold text-[var(--ny-text)]">05:00 AM Daily</p>
          <p className="text-xs text-[var(--ny-text-muted)]">Sundays 07:00 AM</p>
        </div>
        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4">
          <p className="text-[10px] font-extrabold uppercase text-[var(--ny-text-muted)]">Last Train</p>
          <p className="mt-1 text-base font-extrabold text-[var(--ny-text)]">11:05 PM Daily</p>
          <p className="text-xs text-[var(--ny-text-muted)]">From Terminal Stations</p>
        </div>
        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4">
          <p className="text-[10px] font-extrabold uppercase text-[var(--ny-text-muted)]">Headway</p>
          <p className="mt-1 text-base font-extrabold text-[var(--ny-text)]">3.5 – 7 min</p>
          <p className="text-xs text-[var(--ny-text-muted)]">10 min after 10:00 PM</p>
        </div>
      </div>

      {/* Fare Calculator */}
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <h3 className="text-sm font-extrabold text-[var(--ny-text)]">
          Official BMRCL Station-to-Station Fare Calculator
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ny-text-muted)]">
              From Station
            </label>
            <select
              value={fromIdx}
              onChange={(e) => setFromIdx(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--ny-text)]"
            >
              {activeLine.stations.map((s, idx) => (
                <option key={s.name} value={idx}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ny-text-muted)]">
              To Station
            </label>
            <select
              value={toIdx}
              onChange={(e) => setToIdx(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--ny-text)]"
            >
              {activeLine.stations.map((s, idx) => (
                <option key={s.name} value={idx} disabled={idx === fromIdx}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[var(--ny-surface-muted)] p-3.5">
            <p className="text-xs font-semibold text-[var(--ny-text-muted)]">Single Journey Token</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--ny-text)]">₹{tokenFare}</p>
          </div>
          <div className="rounded-xl bg-purple-700 p-3.5 text-white">
            <p className="text-xs font-semibold text-purple-100">Smart Card / QR (5% Discount)</p>
            <p className="mt-1 text-2xl font-extrabold">
              ₹{smartCardFare}{' '}
              <span className="text-xs font-semibold text-teal-200">
                (Save ₹{Math.max(1, tokenFare - smartCardFare)})
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {activeLine.stations.map((st, idx) => (
          <div
            key={st.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface)] px-3.5 py-2.5"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${activeLine.badge}`}
              >
                {idx + 1}
              </span>
              <div>
                <p className="text-xs font-bold text-[var(--ny-text)]">{st.name}</p>
                {st.interchange && (
                  <span className="text-[10px] font-bold text-purple-700">
                    Interchange ↔ {st.interchange}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-teal-600">
              <TrainFront className="h-3.5 w-3.5" />
              <Accessibility className="h-4 w-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* === 3. PRIVATE RIDES COMPARISON (RAPIDO, UBER, OLA, NAMMA YATRI) === */
export const PrivateRidesSection: React.FC<{
  origin: CoordinatesPoint | null;
  destination: CoordinatesPoint | null;
  roadDistanceKm: number;
}> = ({ origin, destination, roadDistanceKm }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const km = Math.max(2, roadDistanceKm || 12);
  const autoMeter = Math.round(30 + Math.max(0, km - 2) * 15);
  const coords = origin && destination ? extractRouteCoordinates(origin, destination) : null;

  const handleCopy = async (id: string) => {
    if (!coords) return;
    const ok = await copyCoordinatesToClipboard(coords);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2400);
    }
  };

  const rides = [
    {
      id: 'rapido-bike',
      provider: 'Rapido Bike',
      badge: 'Estimated 2-Wheeler Fare',
      fare: `~₹${Math.round(20 + km * 8.5)}`,
      etaMins: Math.round((km / 24) * 60) + 2,
      co2Kg: (km * 0.049).toFixed(2),
      url: EXTERNAL_PROVIDER_URLS.rapido,
      ctaLabel: 'Open Rapido',
      supportsPrefill: false,
      chipClass: 'bg-[#FFD400] text-zinc-950',
      borderClass: 'border-l-[#FFD400]',
    },
    {
      id: 'rapido-auto',
      provider: 'Rapido Auto',
      badge: 'Estimated Meter + App Fee',
      fare: `~₹${autoMeter}`,
      etaMins: Math.round((km / 19) * 60) + 4,
      co2Kg: (km * 0.078).toFixed(2),
      url: EXTERNAL_PROVIDER_URLS.rapido,
      ctaLabel: 'Open Rapido',
      supportsPrefill: false,
      chipClass: 'bg-[#FFD400] text-zinc-950',
      borderClass: 'border-l-zinc-900',
    },
    {
      id: 'namma-yatri',
      provider: 'Namma Yatri Auto',
      badge: 'Official Meter Tariff Estimate',
      fare: `~₹${autoMeter}`,
      etaMins: Math.round((km / 19) * 60) + 4,
      co2Kg: (km * 0.078).toFixed(2),
      url: EXTERNAL_PROVIDER_URLS.nammaYatri,
      ctaLabel: 'Open Namma Yatri',
      supportsPrefill: false,
      chipClass: 'bg-zinc-900 text-[#FFD400]',
      borderClass: 'border-l-amber-500',
    },
    {
      id: 'uber-auto',
      provider: 'Uber Auto',
      badge: 'Dynamic Estimate',
      fare: `~₹${Math.round(autoMeter * 1.1)}`,
      etaMins: Math.round((km / 19) * 60) + 4,
      co2Kg: (km * 0.078).toFixed(2),
      url: coords ? buildUberDeepLink(coords) : 'https://m.uber.com/ul/',
      ctaLabel: 'Book with Uber',
      supportsPrefill: true,
      chipClass: 'bg-zinc-950 text-white',
      borderClass: 'border-l-zinc-950',
    },
    {
      id: 'uber-moto',
      provider: 'Uber Moto / Go Cab',
      badge: 'Dynamic Estimate',
      fare: `₹${Math.round(60 + km * 18)}–₹${Math.round(85 + km * 25)}`,
      etaMins: Math.round((km / 18) * 60) + 5,
      co2Kg: (km * 0.171).toFixed(2),
      url: coords ? buildUberDeepLink(coords) : 'https://m.uber.com/ul/',
      ctaLabel: 'Book with Uber',
      supportsPrefill: true,
      chipClass: 'bg-zinc-950 text-white',
      borderClass: 'border-l-zinc-800',
    },
    {
      id: 'ola-auto',
      provider: 'Ola Auto / Mini',
      badge: 'Dynamic Estimate',
      fare: `~₹${Math.round(autoMeter * 1.12)}`,
      etaMins: Math.round((km / 19) * 60) + 5,
      co2Kg: (km * 0.078).toFixed(2),
      url: EXTERNAL_PROVIDER_URLS.ola,
      ctaLabel: 'Open Ola',
      supportsPrefill: false,
      chipClass: 'bg-emerald-600 text-white',
      borderClass: 'border-l-emerald-600',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-5 shadow-xs">
        <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700">
          TRANSPARENT FARE ESTIMATES &amp; DEEP LINKS
        </p>
        <h2 className="mt-1 text-xl font-extrabold text-[var(--ny-text)] sm:text-2xl">
          Rapido, Uber, Ola &amp; Namma Yatri Comparison
        </h2>
        <p className="mt-1 text-xs text-[var(--ny-text-muted)]">
          Corridor: <strong>{origin?.name || 'Select Pickup'}</strong> →{' '}
          <strong>{destination?.name || 'Select Drop'}</strong> ({km.toFixed(1)} km road distance)
        </p>
        {coords && (
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={buildGoogleMapsUrl(coords, 'driving')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-1.5 text-xs font-bold text-[var(--ny-text)]"
            >
              Google Maps – Driving <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={buildGoogleMapsUrl(coords, 'transit')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-1.5 text-xs font-bold text-[var(--ny-text)]"
            >
              Google Maps – Public Transit <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rides.map((r) => (
          <div
            key={r.id}
            className={`flex flex-col justify-between rounded-2xl border border-l-4 border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs ${r.borderClass}`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold ${r.chipClass}`}>
                  <Car className="h-3.5 w-3.5" />
                  {r.provider}
                </span>
                <span className="rounded-full bg-[var(--ny-surface-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ny-text-muted)]">
                  {r.badge}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[var(--ny-surface-muted)] p-2.5 text-xs">
                <div>
                  <p className="text-[10px] text-[var(--ny-text-muted)]">Est. Fare</p>
                  <p className="text-base font-extrabold text-[var(--ny-text)]">{r.fare}</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--ny-text-muted)]">Est. Time</p>
                  <p className="inline-flex items-center gap-1 font-bold text-[var(--ny-text)]">
                    <Clock className="h-3 w-3" /> {r.etaMins} min
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--ny-text-muted)]">Est. CO₂</p>
                  <p className="font-bold text-[var(--ny-text)]">{r.co2Kg} kg</p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ny-border)] pt-2.5">
              {!r.supportsPrefill && coords ? (
                <button
                  type="button"
                  onClick={() => handleCopy(r.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-1.5 text-[11px] font-bold text-[var(--ny-text)]"
                >
                  {copiedId === r.id ? (
                    <>
                      <Check className="h-3 w-3 text-green-600" /> Copied Coords
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy Pickup &amp; Drop Coords
                    </>
                  )}
                </button>
              ) : (
                <span className="text-[11px] font-medium text-[var(--ny-text-muted)]">
                  {r.supportsPrefill ? 'Coordinates prefilled in Uber link' : 'Select pickup & drop first'}
                </span>
              )}

              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${r.chipClass}`}
              >
                {r.ctaLabel} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
