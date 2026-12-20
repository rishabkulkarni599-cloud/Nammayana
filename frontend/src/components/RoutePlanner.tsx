import React, { useState } from 'react';
import {
  Accessibility,
  ArrowUpDown,
  Bus,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Footprints,
  Leaf,
  Loader2,
  Mic,
  Navigation,
  TrainFront,
  Volume2,
  Wallet,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { LocationSearchInput } from './LocationSearchInput';
import { StatusBadge } from './StatusBadge';
import { parseVoiceTranscript } from '../services/api';
import {
  buildGoogleMapsUrl,
  buildUberDeepLink,
  copyCoordinatesToClipboard,
  EXTERNAL_PROVIDER_URLS,
  extractRouteCoordinates,
} from '../utils/deepLinks';
import type { CoordinatesPoint, LanguageCode, RouteOption, RoutePlanResponse } from '../types/transit';
import { t } from '../utils/i18n';

const FILTER_TABS = [
  { id: 'all', label: 'All Possibilities', icon: '✨' },
  { id: 'cheapest', label: 'Cheapest', icon: '💰' },
  { id: 'fastest', label: 'Fastest', icon: '⚡' },
  { id: 'lowest_emission', label: 'Lowest Emission', icon: '🌱' },
  { id: 'public_transport', label: 'Public Transport', icon: '🚌' },
  { id: 'cab_auto', label: 'Cab / Auto', icon: '🚕' },
  { id: 'walking_cycling', label: 'Walking / Cycling', icon: '🚶' },
];

interface RoutePlannerProps {
  language: LanguageCode;
  voiceMuted: boolean;
  origin: CoordinatesPoint | null;
  destination: CoordinatesPoint | null;
  onOriginChange: (p: CoordinatesPoint | null) => void;
  onDestinationChange: (p: CoordinatesPoint | null) => void;
  onSwap: () => void;
  filter: string;
  onFilterChange: (filter: string) => void;
  stepFreeOnly: boolean;
  onStepFreeChange: (val: boolean) => void;
  pickMode: 'origin' | 'destination' | null;
  onTogglePickMode: (mode: 'origin' | 'destination') => void;
  onPlan: () => void;
  loading: boolean;
  error: string | null;
  routePlan: RoutePlanResponse | null;
  selectedRouteId: string | null;
  onSelectRoute: (route: RouteOption) => void;
  onCompleteTrip: (route: RouteOption) => void;
  onOpenFullMap: () => void;
}

interface ProviderStyle {
  badgeLabel: string;
  cardBorder: string;
  headerBg: string;
  iconBg: string;
  icon: React.ReactNode;
}

function getProviderBrandStyle(route: RouteOption): ProviderStyle {
  const mode = route.mode;
  const op = route.operatorCode;

  if (op === 'RAPIDO' || mode === 'TWO_WHEELER') {
    return {
      badgeLabel: 'Rapido Bike / 2W',
      cardBorder: 'border-l-yellow-400',
      headerBg: 'bg-[#FFD400] text-zinc-950',
      iconBg: 'bg-yellow-100 text-zinc-950',
      icon: <Car className="h-4 w-4" />,
    };
  }
  if (op === 'NAMMA_YATRI' || mode === 'AUTO_RICKSHAW') {
    return {
      badgeLabel: 'Namma Yatri / Meter Auto',
      cardBorder: 'border-l-amber-500',
      headerBg: 'bg-zinc-900 text-[#FFD400]',
      iconBg: 'bg-amber-100 text-zinc-900',
      icon: <Car className="h-4 w-4" />,
    };
  }
  if (op === 'UBER_OLA' || op === 'UBER' || mode === 'CAB') {
    return {
      badgeLabel: 'Uber / Ola Cab',
      cardBorder: 'border-l-zinc-900',
      headerBg: 'bg-zinc-950 text-white',
      iconBg: 'bg-zinc-100 text-zinc-900',
      icon: <Car className="h-4 w-4" />,
    };
  }
  if (mode.includes('METRO')) {
    return {
      badgeLabel: 'Namma Metro (BMRCL)',
      cardBorder: 'border-l-purple-600',
      headerBg: 'bg-purple-700 text-white',
      iconBg: 'bg-purple-100 text-purple-700',
      icon: <TrainFront className="h-4 w-4" />,
    };
  }
  if (mode.includes('RAIL')) {
    return {
      badgeLabel: 'SWR Suburban Rail',
      cardBorder: 'border-l-indigo-600',
      headerBg: 'bg-indigo-700 text-white',
      iconBg: 'bg-indigo-100 text-indigo-700',
      icon: <TrainFront className="h-4 w-4" />,
    };
  }
  if (mode.includes('BMTC')) {
    return {
      badgeLabel: 'BMTC City Bus',
      cardBorder: 'border-l-sky-600',
      headerBg: 'bg-sky-600 text-white',
      iconBg: 'bg-sky-100 text-sky-700',
      icon: <Bus className="h-4 w-4" />,
    };
  }
  return {
    badgeLabel: 'Active Eco Mobility',
    cardBorder: 'border-l-teal-600',
    headerBg: 'bg-teal-600 text-white',
    iconBg: 'bg-teal-100 text-teal-700',
    icon: <Footprints className="h-4 w-4" />,
  };
}

export const RoutePlanner: React.FC<RoutePlannerProps> = ({
  language,
  voiceMuted,
  origin,
  destination,
  onOriginChange,
  onDestinationChange,
  onSwap,
  filter,
  onFilterChange,
  stepFreeOnly,
  onStepFreeChange,
  pickMode,
  onTogglePickMode,
  onPlan,
  loading,
  error,
  routePlan,
  selectedRouteId,
  onSelectRoute,
  onCompleteTrip,
  onOpenFullMap,
}) => {
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [guidanceActive, setGuidanceActive] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedRoute =
    routePlan?.routes.find((r) => r.id === selectedRouteId) ?? routePlan?.routes[0] ?? null;

  const coordsPayload =
    origin && destination ? extractRouteCoordinates(origin, destination) : null;

  const handleCopyFallback = async (key: string) => {
    if (!coordsPayload) return;
    const ok = await copyCoordinatesToClipboard(coordsPayload);
    if (ok) {
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2400);
    }
  };

  const speakText = (text: string) => {
    if (voiceMuted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const handleVoiceParse = async (transcript: string) => {
    if (!transcript.trim()) return;
    setVoiceNote('Parsing Bengaluru route query...');
    try {
      const parsed = await parseVoiceTranscript(transcript);
      if (parsed.originCandidates?.[0]) {
        const o = parsed.originCandidates[0];
        onOriginChange({ name: o.name, lat: o.lat, lng: o.lng, area: o.area });
      }
      if (parsed.destinationCandidates?.[0]) {
        const d = parsed.destinationCandidates[0];
        onDestinationChange({ name: d.name, lat: d.lat, lng: d.lng, area: d.area });
      }
      if (parsed.filterPreference) {
        onFilterChange(parsed.filterPreference);
      }
      setVoiceNote(
        `Matched: ${parsed.intent.replace(/_/g, ' ')}${
          parsed.destinationCandidates?.[0] ? ` → ${parsed.destinationCandidates[0].name}` : ''
        }`
      );
    } catch {
      setVoiceNote('Could not parse voice command.');
    }
  };

  const startMicRecognition = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceOpen(true);
      setVoiceNote('Type a query like "from Jayanagar to Electronic City" below.');
      return;
    }
    const rec = new (SpeechRec as new () => {
      lang: string;
      start: () => void;
      onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
      onerror: () => void;
      onend: () => void;
    })();
    rec.lang = 'en-IN';
    setListening(true);
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setVoiceText(text);
      handleVoiceParse(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleStartGuidance = (route: RouteOption) => {
    setGuidanceActive(true);
    const summary = `Starting ${route.title}. Total ${route.roadDistanceKm} kilometers, estimated ${route.durationMins} minutes. ${route.steps
      .map((s, i) => `Step ${i + 1}: ${s.instruction}`)
      .join('. ')}`;
    speakText(summary);
  };

  const handleComplete = (route: RouteOption) => {
    confetti({ particleCount: 75, spread: 65, origin: { y: 0.7 } });
    onCompleteTrip(route);
  };

  return (
    <div className="space-y-4">
      {/* Main Booking Card (Rapido/Uber/Namma Yatri Clean Light Design) */}
      <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[var(--ny-text)] sm:text-lg">
              {t(language, 'routeHeading')}
            </h2>
            <p className="text-xs text-[var(--ny-text-muted)]">
              Enter any Bengaluru locality, block, stage, street, or transit stop
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setVoiceOpen((v) => !v);
              startMicRecognition();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              listening
                ? 'border-red-600 bg-red-600 text-white animate-pulse'
                : 'border-[var(--ny-border)] bg-[var(--ny-surface-muted)] text-[var(--ny-text)] hover:opacity-85'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            {listening ? 'Listening...' : 'Voice Search'}
          </button>
        </div>

        {voiceOpen && (
          <div className="mb-3 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] p-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder='Try "from BTM 2nd Stage to Whitefield" or "cheapest way to reach Majestic"'
                className="flex-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface)] px-3 py-1.5 text-xs text-[var(--ny-text)] outline-none"
              />
              <button
                type="button"
                onClick={() => handleVoiceParse(voiceText)}
                className="rounded-lg bg-[var(--ny-primary)] px-3 py-1.5 text-xs font-bold text-[var(--ny-primary-text)]"
              >
                Parse
              </button>
            </div>
            {voiceNote && (
              <p className="mt-1.5 text-[11px] font-semibold text-[var(--ny-text-muted)]">{voiceNote}</p>
            )}
          </div>
        )}

        <div className="space-y-3">
          <LocationSearchInput
            label="Pickup Location"
            placeholder="e.g. Jayanagar, BTM 2nd Stage, HSR Layout, Majestic..."
            value={origin}
            onSelect={onOriginChange}
            onRequestMapPick={() => onTogglePickMode('origin')}
            isPickingOnMap={pickMode === 'origin'}
            accentColor="pickup"
            showGpsButton
          />

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onSwap}
              aria-label="Swap pickup and destination"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-1 text-[11px] font-bold text-[var(--ny-text)] transition hover:bg-[var(--ny-primary)] hover:text-[var(--ny-primary-text)]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              Swap Pickup &amp; Drop
            </button>
          </div>

          <LocationSearchInput
            label="Destination"
            placeholder="e.g. Koramangala 5th Block, Silk Board, Marathahalli, Whitefield..."
            value={destination}
            onSelect={onDestinationChange}
            onRequestMapPick={() => onTogglePickMode('destination')}
            isPickingOnMap={pickMode === 'destination'}
            accentColor="drop"
          />
        </div>

        {/* Distance + Google Maps Navigation Strip */}
        {routePlan && coordsPayload && (
          <div className="mt-4 space-y-2 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5 font-semibold text-[var(--ny-text)]">
                <span>
                  Road: <strong>{routePlan.distanceMetrics.roadDistanceKm} km</strong>
                </span>
                <span className="opacity-40">|</span>
                <span>
                  Straight-line: <strong>{routePlan.distanceMetrics.straightLineDistanceKm} km</strong>
                </span>
                <span className="opacity-40">|</span>
                <span>
                  Est. Drive: <strong>~{routePlan.distanceMetrics.osrmDurationMins} min</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenFullMap}
                className="font-bold underline text-[var(--ny-text)]"
              >
                Expand Map
              </button>
            </div>

            {/* 3 Dedicated Google Maps Modes */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--ny-border)] pt-2">
              <span className="text-[11px] font-bold text-[var(--ny-text-muted)]">Navigate:</span>
              <a
                href={buildGoogleMapsUrl(coordsPayload, 'driving')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--ny-text)] hover:opacity-80"
              >
                Google Maps – Driving <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={buildGoogleMapsUrl(coordsPayload, 'walking')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--ny-text)] hover:opacity-80"
              >
                Google Maps – Walking <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={buildGoogleMapsUrl(coordsPayload, 'transit')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--ny-text)] hover:opacity-80"
              >
                Google Maps – Public Transit <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ny-border)] pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--ny-text)]">
            <input
              type="checkbox"
              checked={stepFreeOnly}
              onChange={(e) => onStepFreeChange(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[var(--ny-accent)]"
            />
            <Accessibility className="h-4 w-4 text-[var(--ny-text-muted)]" />
            Step-free accessible transit only
          </label>

          <button
            type="button"
            onClick={onPlan}
            disabled={!origin || !destination || loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--ny-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--ny-primary-text)] shadow-xs transition hover:bg-[var(--ny-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Finding Routes...
              </>
            ) : (
              <>
                <Navigation className="h-4 w-4" />
                Find Routes
              </>
            )}
          </button>
        </div>
      </div>

      {/* One-Click External App Quick Launcher (Uber, Rapido, Ola, Namma Yatri) */}
      {coordsPayload && (
        <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--ny-text)]">
                One-Click Ride App Integrations
              </h3>
              <p className="text-[11px] text-[var(--ny-text-muted)]">
                Uber supports coordinate prefilling via deep link; Rapido, Ola &amp; Namma Yatri open with instant coordinate copy fallback.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyFallback('quick-copy')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-1.5 text-xs font-bold text-[var(--ny-text)] hover:opacity-85"
            >
              {copiedId === 'quick-copy' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-green-600" />
                  Coordinates Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Pickup &amp; Drop Coords
                </>
              )}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <a
              href={buildUberDeepLink(coordsPayload)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-zinc-800"
            >
              Book with Uber <ExternalLink className="h-3 w-3" />
            </a>

            <a
              href={EXTERNAL_PROVIDER_URLS.rapido}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFD400] px-3 py-2 text-xs font-extrabold text-zinc-950 transition hover:brightness-95"
            >
              Open Rapido <ExternalLink className="h-3 w-3" />
            </a>

            <a
              href={EXTERNAL_PROVIDER_URLS.ola}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700"
            >
              Open Ola <ExternalLink className="h-3 w-3" />
            </a>

            <a
              href={EXTERNAL_PROVIDER_URLS.nammaYatri}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-900 bg-yellow-300 px-3 py-2 text-xs font-extrabold text-zinc-950 transition hover:bg-yellow-400"
            >
              Namma Yatri <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
          {error}
        </div>
      )}

      {/* 7 Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)] shadow-2xs'
                  : 'border border-[var(--ny-border)] bg-[var(--ny-surface)] text-[var(--ny-text-muted)] hover:text-[var(--ny-text)]'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Transport Mode Comparison Cards */}
      {routePlan && (
        <div className="space-y-3">
          {routePlan.routes.length === 0 ? (
            <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-6 text-center text-sm text-[var(--ny-text-muted)]">
              No routes matched this filter for {routePlan.distanceMetrics.roadDistanceKm} km. Try{' '}
              <strong>All Possibilities</strong>.
            </div>
          ) : (
            routePlan.routes.map((route) => {
              const isSelected = route.id === selectedRoute?.id;
              const style = getProviderBrandStyle(route);

              return (
                <div
                  key={route.id}
                  onClick={() => onSelectRoute(route)}
                  className={`cursor-pointer rounded-2xl border border-l-4 bg-[var(--ny-surface)] p-4 transition ${
                    style.cardBorder
                  } ${
                    isSelected
                      ? 'border-[var(--ny-accent)] ring-2 ring-[var(--ny-primary)]/50 shadow-md'
                      : 'border-[var(--ny-border)] hover:shadow-sm'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}>
                        {style.icon}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-[var(--ny-text)]">
                            {route.title}
                          </h3>
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${style.headerBg}`}>
                            {route.corridorCode}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--ny-text-muted)]">
                          {route.operatorName} · {route.corridorName}
                        </p>
                      </div>
                    </div>

                    <StatusBadge badge={route.statusBadge} />
                  </div>

                  {/* Metrics Grid */}
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[var(--ny-surface-muted)] p-2.5 text-xs sm:grid-cols-4">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[var(--ny-text-muted)]" />
                      <strong className="text-[var(--ny-text)]">{route.durationMins} min</strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-[var(--ny-text-muted)]" />
                      <strong className="text-[var(--ny-text)]">
                        {route.fareInr === 0 ? 'Free' : `₹${route.fareInr}`}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Navigation className="h-3.5 w-3.5 text-[var(--ny-text-muted)]" />
                      <strong className="text-[var(--ny-text)]">{route.roadDistanceKm} km</strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        {Math.round(route.co2EmissionKg * 1000)} g CO₂
                      </strong>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] text-[var(--ny-text-muted)]">
                    {route.trafficCondition} · {route.dataIntegrityNote}
                  </p>

                  {/* Provider Action + Guidance + Log Trip */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ny-border)] pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {coordsPayload && route.operatorCode === 'UBER_OLA' && (
                        <>
                          <a
                            href={buildUberDeepLink(coordsPayload)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            Book with Uber <ExternalLink className="h-3 w-3" />
                          </a>
                          <a
                            href={EXTERNAL_PROVIDER_URLS.ola}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            Open Ola <ExternalLink className="h-3 w-3" />
                          </a>
                        </>
                      )}

                      {coordsPayload && route.operatorCode === 'RAPIDO' && (
                        <>
                          <a
                            href={EXTERNAL_PROVIDER_URLS.rapido}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FFD400] px-2.5 py-1 text-[11px] font-extrabold text-zinc-950"
                          >
                            Open Rapido <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyFallback(route.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-2 py-1 text-[11px] font-bold text-[var(--ny-text)]"
                          >
                            {copiedId === route.id ? (
                              <>
                                <Check className="h-3 w-3 text-green-600" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Copy Coords
                              </>
                            )}
                          </button>
                        </>
                      )}

                      {coordsPayload && route.operatorCode === 'NAMMA_YATRI' && (
                        <>
                          <a
                            href={EXTERNAL_PROVIDER_URLS.nammaYatri}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg bg-yellow-300 px-2.5 py-1 text-[11px] font-extrabold text-zinc-950"
                          >
                            Open Namma Yatri <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyFallback(route.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-2 py-1 text-[11px] font-bold text-[var(--ny-text)]"
                          >
                            {copiedId === route.id ? (
                              <>
                                <Check className="h-3 w-3 text-green-600" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Copy Coords
                              </>
                            )}
                          </button>
                        </>
                      )}

                      {coordsPayload && route.category === 'PUBLIC_TRANSPORT' && (
                        <a
                          href={buildGoogleMapsUrl(coordsPayload, 'transit')}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-2.5 py-1 text-[11px] font-bold text-[var(--ny-text)]"
                        >
                          Transit in Google Maps <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

                      {coordsPayload && route.category === 'WALKING_CYCLING' && (
                        <a
                          href={buildGoogleMapsUrl(coordsPayload, 'walking')}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-2.5 py-1 text-[11px] font-bold text-[var(--ny-text)]"
                        >
                          Walk in Google Maps <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRoute(route);
                          handleStartGuidance(route);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--ny-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--ny-text)] hover:bg-[var(--ny-surface-muted)]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Guidance
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleComplete(route);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--ny-primary)] px-3 py-1 text-[11px] font-extrabold text-[var(--ny-primary-text)] hover:bg-[var(--ny-primary-hover)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Log Trip
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {/* Bottom Active Route Breakdown */}
          {selectedRoute && (
            <div className="rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--ny-text-muted)]">
                    Active Route Breakdown
                  </span>
                  <h4 className="text-sm font-extrabold text-[var(--ny-text)]">
                    {selectedRoute.title} ({selectedRoute.corridorCode})
                  </h4>
                </div>
                {guidanceActive && (
                  <span className="rounded-full bg-[var(--ny-primary)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ny-primary-text)]">
                    Audio Guidance Active
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-2">
                {selectedRoute.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-3 py-2 text-xs"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ny-primary)] text-[11px] font-extrabold text-[var(--ny-primary-text)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[var(--ny-text)]">{step.instruction}</p>
                      <p className="text-[10px] text-[var(--ny-text-muted)]">
                        {step.mode} · {step.distanceKm.toFixed(1)} km
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-[var(--ny-text)]">
                      {step.durationMins} min
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
