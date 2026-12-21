export type ThemeId =
  | 'rapido-yellow'
  | 'light'
  | 'midnight-dark'
  | 'system'
  | 'ocean-blue'
  | 'eco-emerald'
  | 'namma-metro'
  | 'minimal-grey';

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
    name: 'LocalPulse Yellow',
    subtitle: 'Warm yellow, cream & bold ink borders',
    isDark: false,
    previewColors: ['#FFCC29', '#FFF8EB', '#18132B'],
  },
  {
    id: 'light',
    name: 'Light',
    subtitle: 'Clean crisp white & slate contrast',
    isDark: false,
    previewColors: ['#FFFFFF', '#F8FAFC', '#18132B'],
  },
  {
    id: 'midnight-dark',
    name: 'Dark',
    subtitle: 'Low-light navy & electric sky accents',
    isDark: true,
    previewColors: ['#0B1120', '#1E293B', '#38BDF8'],
  },
  {
    id: 'system',
    name: 'System Default',
    subtitle: 'Matches your device light/dark preference',
    isDark: false,
    previewColors: ['#FFCC29', '#0B1120', '#2B50EC'],
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    subtitle: 'Calm cobalt, sky tint & deep navy',
    isDark: false,
    previewColors: ['#2563EB', '#EFF6FF', '#0F172A'],
  },
  {
    id: 'eco-emerald',
    name: 'Emerald Green',
    subtitle: 'Fresh green, mint tint & charcoal',
    isDark: false,
    previewColors: ['#059669', '#ECFDF5', '#0F172A'],
  },
  {
    id: 'namma-metro',
    name: 'Purple',
    subtitle: 'Namma Metro purple & teal accents',
    isDark: false,
    previewColors: ['#7C3AED', '#F3E8FF', '#0D9488'],
  },
  {
    id: 'minimal-grey',
    name: 'Minimal Grey',
    subtitle: 'Subtle monochrome zinc & white',
    isDark: false,
    previewColors: ['#52525B', '#F4F4F5', '#18181B'],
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
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const resolvedId = themeId === 'system' ? (prefersDark ? 'midnight-dark' : 'light') : config.id;
  const isDark = resolvedId === 'midnight-dark';

  root.setAttribute('data-theme', resolvedId);
  root.classList.toggle('dark', isDark);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // ignore storage failures
  }
}
