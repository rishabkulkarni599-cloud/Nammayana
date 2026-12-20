export type ThemeId =
  | 'rapido-yellow'
  | 'eco-emerald'
  | 'namma-metro'
  | 'bengaluru-sunset'
  | 'midnight-dark';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  previewColors: [string, string, string];
}

export const THEME_STORAGE_KEY = 'nammayana_theme_v1';
export const DEFAULT_THEME_ID: ThemeId = 'rapido-yellow';

export const THEMES: ThemeConfig[] = [
  {
    id: 'rapido-yellow',
    name: 'Rapido Yellow',
    subtitle: 'Bright yellow, crisp white & charcoal',
    isDark: false,
    previewColors: ['#FFD400', '#FFFFFF', '#18181B'],
  },
  {
    id: 'eco-emerald',
    name: 'Eco Emerald',
    subtitle: 'Fresh green, white & subtle mint',
    isDark: false,
    previewColors: ['#059669', '#F2FBF6', '#0F172A'],
  },
  {
    id: 'namma-metro',
    name: 'Namma Metro',
    subtitle: 'Purple, teal & clean white',
    isDark: false,
    previewColors: ['#7C3AED', '#0D9488', '#FFFFFF'],
  },
  {
    id: 'bengaluru-sunset',
    name: 'Bengaluru Sunset',
    subtitle: 'Warm amber, orange, slate & white',
    isDark: false,
    previewColors: ['#EA580C', '#F59E0B', '#FFFFFF'],
  },
  {
    id: 'midnight-dark',
    name: 'Midnight Dark',
    subtitle: 'Optional low-light dark theme',
    isDark: true,
    previewColors: ['#0F172A', '#1E293B', '#38BDF8'],
  },
];

export function loadSavedTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
    if (raw && THEMES.some((t) => t.id === raw)) {
      return raw;
    }
  } catch {
    // ignore storage failures
  }
  return DEFAULT_THEME_ID;
}

export function applyThemeToDocument(themeId: ThemeId): void {
  const config = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const root = document.documentElement;
  root.setAttribute('data-theme', config.id);
  root.classList.toggle('dark', config.isDark);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, config.id);
  } catch {
    // ignore storage failures
  }
}
