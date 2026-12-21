import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bus,
  Car,
  Check,
  ChevronDown,
  Compass,
  Home,
  Leaf,
  Map as MapIcon,
  Palette,
  Radar,
  Radio,
  Settings,
  TrainFront,
} from 'lucide-react';
import { t } from '../utils/i18n';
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
  language,
  themeId,
  onChangeTheme,
  onOpenSettings,
  onOpenSos,
  backendStatus,
  onRetryHealth,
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
      <header className="sticky top-0 z-40 border-b-[2.5px] border-[#18132B] bg-[#FFCC29] text-[#18132B]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="nb-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#18132B] text-[#FFCC29]">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-[#18132B]">
              nammayana<span className="text-[#FF5A36]">.</span>
            </span>
          </button>

          {/* Clean Pill Navigation */}
          <nav className="hidden items-center gap-1 rounded-full border-2 border-[#18132B] bg-white p-1 shadow-[3px_3px_0px_#18132B] lg:flex">
            {desktopTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? 'bg-[#18132B] text-[#FFCC29]'
                      : 'text-[#18132B] hover:bg-[#FFF3D1]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2">
            {/* Theme Switcher */}
            <div ref={themeMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setThemeOpen((o) => !o)}
                aria-expanded={themeOpen}
                aria-label="Choose Color Theme"
                className="nb-btn inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#18132B]"
              >
                <Palette className="h-3.5 w-3.5" />
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {themeOpen && (
                <div className="nb-card-lg absolute right-0 z-50 mt-2 w-64 rounded-2xl bg-white p-2">
                  <p className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4E4765]">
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
                              ? 'bg-[#FFCC29] text-[#18132B]'
                              : 'hover:bg-[#FFF3D1] text-[#18132B]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex shrink-0 items-center gap-0.5">
                              {th.previewColors.map((hex) => (
                                <span
                                  key={hex}
                                  className="inline-block h-3.5 w-3.5 rounded-full border border-[#18132B]/30"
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

            {/* Backend Status */}
            <button
              type="button"
              onClick={onRetryHealth}
              title="Backend connection status"
              className={`nb-btn hidden items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-extrabold sm:inline-flex ${
                backendStatus === 'online'
                  ? 'bg-emerald-100 text-emerald-900'
                  : backendStatus === 'waking'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-red-100 text-red-900'
              }`}
            >
              <Activity className={`h-3 w-3 ${backendStatus === 'waking' ? 'animate-spin' : ''}`} />
              <span>
                {backendStatus === 'online'
                  ? `Live`
                  : backendStatus === 'waking'
                    ? 'Waking...'
                    : 'Offline'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              className="nb-btn rounded-full bg-white p-2 text-[#18132B]"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSos}
              className="nb-btn inline-flex items-center gap-1 rounded-full bg-[#FF5A36] px-3 py-1.5 text-xs font-extrabold text-white"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              SOS
            </button>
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
