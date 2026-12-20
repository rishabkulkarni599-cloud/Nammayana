import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bus,
  Car,
  Check,
  ChevronDown,
  Compass,
  Globe,
  Home,
  Leaf,
  Map as MapIcon,
  Palette,
  Radar,
  Radio,
  Settings,
  TrainFront,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BENGALURU_HUBS, LANGUAGES, t } from '../utils/i18n';
import { THEMES, type ThemeId } from '../utils/themes';
import type { AppTab, CoordinatesPoint, Corridor, LanguageCode } from '../types/transit';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  selectedHub: CoordinatesPoint;
  onSelectHub: (hub: CoordinatesPoint) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  voiceMuted: boolean;
  onToggleVoice: () => void;
  themeId: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onOpenSettings: () => void;
  onOpenSos: () => void;
  backendStatus: 'waking' | 'online' | 'offline';
  backendLatency: number | null;
  onRetryHealth: () => void;
  presets: Corridor[];
  onSelectCorridor: (corridor: Corridor) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  selectedHub,
  onSelectHub,
  language,
  onChangeLanguage,
  voiceMuted,
  onToggleVoice,
  themeId,
  onChangeTheme,
  onOpenSettings,
  onOpenSos,
  backendStatus,
  backendLatency,
  onRetryHealth,
  presets,
  onSelectCorridor,
}) => {
  const [themeOpen, setThemeOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentTheme = THEMES.find((th) => th.id === themeId) || THEMES[0];

  const desktopTabs: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t(language, 'home'), icon: <Home className="h-3.5 w-3.5" /> },
    { id: 'map', label: t(language, 'map'), icon: <MapIcon className="h-3.5 w-3.5" /> },
    { id: 'transport', label: t(language, 'transport'), icon: <Bus className="h-3.5 w-3.5" /> },
    { id: 'fleet', label: t(language, 'fleet'), icon: <Radio className="h-3.5 w-3.5" /> },
    { id: 'environment', label: t(language, 'environment'), icon: <Leaf className="h-3.5 w-3.5" /> },
    { id: 'nearby', label: t(language, 'nearby'), icon: <Radar className="h-3.5 w-3.5" /> },
  ];

  const mobileTabs: { id: AppTab | 'settings'; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t(language, 'home'), icon: <Home className="h-4 w-4" /> },
    { id: 'map', label: t(language, 'map'), icon: <MapIcon className="h-4 w-4" /> },
    { id: 'transport', label: t(language, 'transport'), icon: <Bus className="h-4 w-4" /> },
    { id: 'fleet', label: t(language, 'fleet'), icon: <Radio className="h-4 w-4" /> },
    { id: 'environment', label: 'Eco', icon: <Leaf className="h-4 w-4" /> },
    { id: 'bmtc', label: 'BMTC', icon: <Bus className="h-4 w-4" /> },
    { id: 'metro', label: 'Metro', icon: <TrainFront className="h-4 w-4" /> },
    { id: 'rides', label: 'Rides', icon: <Car className="h-4 w-4" /> },
    { id: 'nearby', label: 'Nearby', icon: <Radar className="h-4 w-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--ny-header-border)] bg-[var(--ny-header-bg)] text-[var(--ny-header-text)] shadow-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Brand + Hub Quick-Selector */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ny-primary)] text-[var(--ny-primary-text)] shadow-xs">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-extrabold tracking-tight text-[var(--ny-text)]">
                    NammaYana
                  </span>
                  <span className="hidden rounded-full bg-[var(--ny-accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ny-accent-text)] sm:inline">
                    ನಮ್ಮ ಬೆಂಗಳೂರು
                  </span>
                </div>
                <p className="hidden text-[10px] text-[var(--ny-text-muted)] xl:block">
                  {t(language, 'subtitle')}
                </p>
              </div>
            </button>

            <div className="hidden items-center gap-1.5 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-2.5 py-1 xl:flex">
              <span className="text-[11px] font-bold text-[var(--ny-text-muted)]">Hub:</span>
              <select
                aria-label="Select Bengaluru Hub"
                value={selectedHub.name}
                onChange={(e) => {
                  const found = BENGALURU_HUBS.find((h) => h.name === e.target.value);
                  if (found) onSelectHub(found);
                }}
                className="max-w-[165px] bg-transparent text-xs font-semibold text-[var(--ny-text)] outline-none [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-slate-900 dark:[&>option]:text-white"
              >
                {BENGALURU_HUBS.map((hub) => (
                  <option key={hub.name} value={hub.name}>
                    {hub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Core 6 Desktop Tabs */}
          <nav className="hidden items-center gap-1 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] p-1 lg:flex">
            {desktopTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)] shadow-2xs'
                      : 'text-[var(--ny-text-muted)] hover:bg-[var(--ny-surface)] hover:text-[var(--ny-text)]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls + Theme Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Theme Switcher Dropdown */}
            <div ref={themeMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setThemeOpen((o) => !o)}
                aria-expanded={themeOpen}
                aria-label="Choose Color Theme"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--ny-text)] shadow-2xs transition hover:bg-[var(--ny-surface-muted)]"
              >
                <Palette className="h-3.5 w-3.5" />
                <span className="flex items-center gap-0.5">
                  {currentTheme.previewColors.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </span>
                <span className="hidden sm:inline">{currentTheme.name}</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {themeOpen && (
                <div className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-2 shadow-xl">
                  <p className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--ny-text-muted)]">
                    Select App Theme
                  </p>
                  <div className="mt-1 space-y-1">
                    {THEMES.map((th) => {
                      const selected = th.id === themeId;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => {
                            onChangeTheme(th.id);
                            setThemeOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                            selected
                              ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)]'
                              : 'hover:bg-[var(--ny-surface-muted)] text-[var(--ny-text)]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex shrink-0 items-center gap-0.5">
                              {th.previewColors.map((hex) => (
                                <span
                                  key={hex}
                                  className="inline-block h-3.5 w-3.5 rounded-full border border-slate-300 shadow-2xs"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold">{th.name}</p>
                              <p className="truncate text-[10px] opacity-80">{th.subtitle}</p>
                            </div>
                          </div>
                          {selected && <Check className="h-4 w-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Backend Health Pill */}
            <button
              type="button"
              onClick={onRetryHealth}
              title="Backend connection status"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                backendStatus === 'online'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : backendStatus === 'waking'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              <Activity className={`h-3 w-3 ${backendStatus === 'waking' ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">
                {backendStatus === 'online'
                  ? `Live${backendLatency ? ` ${backendLatency}ms` : ''}`
                  : backendStatus === 'waking'
                    ? 'Waking...'
                    : 'Offline'}
              </span>
            </button>

            {/* Language Selector */}
            <div className="hidden items-center gap-1 rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface-muted)] px-2 py-1 md:flex">
              <Globe className="h-3.5 w-3.5 text-[var(--ny-text-muted)]" />
              <select
                aria-label="Select Interface Language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-semibold text-[var(--ny-text)] outline-none [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-slate-900 dark:[&>option]:text-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleVoice}
              title={voiceMuted ? 'Unmute Voice Guidance' : 'Mute Voice Guidance'}
              className="rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-1.5 text-[var(--ny-text)] hover:bg-[var(--ny-surface-muted)]"
            >
              {voiceMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Application & Accessibility Settings"
              className="rounded-xl border border-[var(--ny-border)] bg-[var(--ny-surface)] p-1.5 text-[var(--ny-text)] hover:bg-[var(--ny-surface-muted)]"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSos}
              className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-2.5 py-1.5 text-xs font-extrabold text-white shadow-2xs hover:bg-red-700"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              SOS
            </button>
          </div>
        </div>

        {/* Clean Light Sub-Header Strip: Deep Views + Preset Corridors */}
        <div className="border-t border-[var(--ny-border)] bg-[var(--ny-bg-tint)] px-3 py-1.5 sm:px-5">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 text-[11px]">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 font-extrabold uppercase tracking-wider text-[var(--ny-text-muted)]">
                Quick Corridors:
              </span>
              {presets.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCorridor(c)}
                  className="shrink-0 rounded-full border border-[var(--ny-border)] bg-[var(--ny-surface)] px-2.5 py-0.5 font-semibold text-[var(--ny-text)] transition hover:border-[var(--ny-accent)] hover:bg-[var(--ny-primary)] hover:text-[var(--ny-primary-text)]"
                >
                  {c.code}: {c.originName.split('(')[0].trim()} →{' '}
                  {c.destinationName.split('(')[0].trim()}
                </button>
              ))}
            </div>

            <div className="hidden items-center gap-1.5 md:flex">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ny-text-muted)]">
                Explore:
              </span>
              {(['bmtc', 'metro', 'rides'] as AppTab[]).map((subTab) => (
                <button
                  key={subTab}
                  type="button"
                  onClick={() => onSelectTab(subTab)}
                  className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold transition ${
                    activeTab === subTab
                      ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)]'
                      : 'border border-[var(--ny-border)] bg-[var(--ny-surface)] text-[var(--ny-text)] hover:bg-[var(--ny-surface-muted)]'
                  }`}
                >
                  {subTab.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ny-border)] bg-[var(--ny-surface)]/95 pb-[max(0.25rem,env(safe-area-inset-bottom))] text-[var(--ny-text-muted)] backdrop-blur-md lg:hidden">
        <div className="flex overflow-x-auto px-1 py-1">
          {mobileTabs.map((item) => {
            const isActive = item.id !== 'settings' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'settings' ? onOpenSettings() : onSelectTab(item.id)
                }
                className={`flex min-w-[66px] flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-bold transition ${
                  isActive
                    ? 'bg-[var(--ny-primary)] text-[var(--ny-primary-text)]'
                    : 'text-[var(--ny-text-muted)] hover:text-[var(--ny-text)]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
