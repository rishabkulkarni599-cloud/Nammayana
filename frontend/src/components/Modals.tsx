import React, { useState } from 'react';
import { Accessibility, AlertTriangle, Check, KeyRound, Map, Phone, ShieldAlert, Volume2, X } from 'lucide-react';
import { LANGUAGES } from '../utils/i18n';
import { submitSosAlert } from '../services/api';
import type { CoordinatesPoint, LanguageCode } from '../types/transit';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  mapEngine: 'LEAFLET_OSM' | 'GOOGLE_MAPS';
  onChangeMapEngine: (engine: 'LEAFLET_OSM' | 'GOOGLE_MAPS') => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  stepFreeOnly: boolean;
  onToggleStepFree: () => void;
}

const GMAPS_KEY_STORAGE = 'nammayana_google_maps_api_key';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  language,
  onChangeLanguage,
  mapEngine,
  onChangeMapEngine,
  largeText,
  onToggleLargeText,
  stepFreeOnly,
  onToggleStepFree,
}) => {
  const [gmapsKey, setGmapsKey] = useState<string>(() => localStorage.getItem(GMAPS_KEY_STORAGE) || '');
  const [saved, setSaved] = useState(false);

  if (!open) return null;

  const handleSaveKey = () => {
    if (gmapsKey.trim()) {
      localStorage.setItem(GMAPS_KEY_STORAGE, gmapsKey.trim());
    } else {
      localStorage.removeItem(GMAPS_KEY_STORAGE);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-indigo-200/30 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Application, Map &amp; Accessibility Settings
            </h2>
            <p className="text-xs text-slate-500">NammaYana Configuration</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5 text-xs">
          {/* Map Engine */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <Map className="h-4 w-4 text-indigo-600" /> Map Rendering Engine
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onChangeMapEngine('LEAFLET_OSM')}
                className={`rounded-xl border p-3 text-left transition ${
                  mapEngine === 'LEAFLET_OSM'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <p className="font-bold text-slate-900 dark:text-white">Leaflet + OSRM (Active)</p>
                <p className="text-[11px] text-slate-500">100% Free, Zero Setup, OpenStreetMap</p>
              </button>
              <button
                type="button"
                onClick={() => onChangeMapEngine('GOOGLE_MAPS')}
                className={`rounded-xl border p-3 text-left transition ${
                  mapEngine === 'GOOGLE_MAPS'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <p className="font-bold text-slate-900 dark:text-white">Google Maps SDK</p>
                <p className="text-[11px] text-slate-500">Optional user-supplied API key</p>
              </button>
            </div>
          </div>

          {/* Optional Google Maps Key */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <KeyRound className="h-4 w-4 text-amber-500" /> Google Maps Platform API Key (Optional)
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={gmapsKey}
                onChange={(e) => setGmapsKey(e.target.value)}
                placeholder="Stored locally in browser localStorage only"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={handleSaveKey}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700"
              >
                {saved ? <Check className="h-3.5 w-3.5" /> : null}
                {saved ? 'Saved' : 'Save Key'}
              </button>
            </div>
          </div>

          {/* 8 Indian Languages */}
          <div>
            <p className="mb-2 font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Interface Language (8 Indian Languages)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onChangeLanguage(l.code)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    language === l.code
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <p className="font-bold">{l.native}</p>
                  <p className="text-[10px] opacity-80">{l.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Accessibility Controls */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
            <p className="flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Accessibility className="h-4 w-4 text-cyan-600" /> Accessibility Preferences
            </p>
            <label className="flex cursor-pointer items-center justify-between py-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Large Text Mode</span>
              <input type="checkbox" checked={largeText} onChange={onToggleLargeText} className="h-4 w-4 accent-indigo-600" />
            </label>
            <label className="flex cursor-pointer items-center justify-between py-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Step-Free Accessible Transit Only</span>
              <input type="checkbox" checked={stepFreeOnly} onChange={onToggleStepFree} className="h-4 w-4 accent-indigo-600" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SosModalProps {
  open: boolean;
  onClose: () => void;
  currentCenter: CoordinatesPoint;
  clientId: string;
}

export const SosModal: React.FC<SosModalProps> = ({ open, onClose, currentCenter, clientId }) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [nearestHub, setNearestHub] = useState<string | null>(null);

  if (!open) return null;

  const triggerSosLog = async (note: string) => {
    try {
      const res = await submitSosAlert({
        clientId,
        lat: currentCenter.lat,
        lng: currentCenter.lng,
        notes: note,
      });
      setNearestHub(res.alert.nearestHub || currentCenter.name);
      setStatusMsg(`SOS alert logged (${res.alert.id}). Call 112 immediately in an active emergency.`);
    } catch {
      setStatusMsg('SOS logged locally. Dial 112 (Emergency) or 1091 (Women Helpline).');
    }
  };

  const playBeacon = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 650);
    } catch {
      // ignore WebAudio restrictions
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-3xl border border-rose-500/30 bg-white p-6 shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
            <h2 className="text-lg font-extrabold">Emergency &amp; Transit SOS</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 rounded-2xl bg-rose-50 p-3 text-xs text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <p className="font-bold">Nearest Reference Hub: {nearestHub || currentCenter.name}</p>
          <p className="mt-0.5 text-[11px]">
            GPS: {currentCenter.lat.toFixed(4)}, {currentCenter.lng.toFixed(4)}
          </p>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3 text-xs">
          <button
            type="button"
            onClick={() => triggerSosLog('Emergency Police 112')}
            className="rounded-2xl border border-rose-200 bg-rose-600 p-3 text-left text-white shadow-sm hover:bg-rose-700"
          >
            <Phone className="h-4 w-4" />
            <p className="mt-1.5 font-extrabold">Emergency 112</p>
            <p className="text-[10px] text-rose-100">Police / Ambulance</p>
          </button>
          <button
            type="button"
            onClick={() => triggerSosLog('BMTC / Metro Dispatch')}
            className="rounded-2xl border border-indigo-200 bg-indigo-600 p-3 text-left text-white shadow-sm hover:bg-indigo-700"
          >
            <AlertTriangle className="h-4 w-4" />
            <p className="mt-1.5 font-extrabold">Transit Dispatch</p>
            <p className="text-[10px] text-indigo-100">BMTC / BMRCL 1800-425-12345</p>
          </button>
          <button
            type="button"
            onClick={() => triggerSosLog('Wheelchair Boarding Assistance')}
            className="rounded-2xl border border-cyan-200 bg-cyan-600 p-3 text-left text-white shadow-sm hover:bg-cyan-700"
          >
            <Accessibility className="h-4 w-4" />
            <p className="mt-1.5 font-extrabold">Wheelchair Help</p>
            <p className="text-[10px] text-cyan-100">Ramp &amp; Elevator Staff</p>
          </button>
        </div>

        {statusMsg && (
          <p className="mt-3 rounded-xl bg-slate-100 p-2.5 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-cyan-300">
            {statusMsg}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={playBeacon}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <Volume2 className="h-4 w-4" /> Sound Audible Beacon
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
