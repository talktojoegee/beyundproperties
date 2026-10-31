export const WALLPAPER_SOURCES = ['none', 'preset', 'custom'] as const;
export type WallpaperSource = (typeof WALLPAPER_SOURCES)[number];

export interface WallpaperPreference {
  source: WallpaperSource;
  presetId?: string | null;
  customUrl?: string | null;
}

export interface UiPreferences {
  wallpaper: WallpaperPreference;
}

export const DEFAULT_WALLPAPER_PREFERENCE: WallpaperPreference = {
  source: 'none',
  presetId: null,
  customUrl: null,
};

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
  wallpaper: DEFAULT_WALLPAPER_PREFERENCE,
};

export const WALLPAPER_STORAGE_KEY = 'chms-wallpaper';

export interface WallpaperPreset {
  id: string;
  name: string;
  description: string;
  kind: 'image' | 'css';
  /** Public path for image presets */
  src?: string;
  /** CSS background for css presets */
  background?: string;
  /** Suggested overlay so content stays readable */
  overlay: 'light' | 'dark';
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'timber',
    name: 'Dark timber',
    description: 'Walnut grain',
    kind: 'image',
    src: '/wallpapers/timber.jpg',
    overlay: 'dark',
  },
  {
    id: 'oak',
    name: 'Light oak',
    description: 'Warm planks',
    kind: 'image',
    src: '/wallpapers/oak.jpg',
    overlay: 'light',
  },
  {
    id: 'linen',
    name: 'Linen',
    description: 'Soft weave',
    kind: 'image',
    src: '/wallpapers/linen.jpg',
    overlay: 'light',
  },
  {
    id: 'marble',
    name: 'Marble',
    description: 'Polished stone',
    kind: 'image',
    src: '/wallpapers/marble.jpg',
    overlay: 'light',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Deep water',
    kind: 'image',
    src: '/wallpapers/ocean.jpg',
    overlay: 'dark',
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Misty pines',
    kind: 'image',
    src: '/wallpapers/forest.jpg',
    overlay: 'dark',
  },
  {
    id: 'dusk',
    name: 'Dusk',
    description: 'Desert sky',
    kind: 'image',
    src: '/wallpapers/dusk.jpg',
    overlay: 'dark',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    description: 'Night lights',
    kind: 'image',
    src: '/wallpapers/aurora.jpg',
    overlay: 'dark',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Deep slate',
    kind: 'css',
    background:
      'radial-gradient(1200px 600px at 10% 0%, rgba(99,102,241,0.28), transparent 55%), radial-gradient(900px 500px at 100% 100%, rgba(14,165,233,0.18), transparent 50%), linear-gradient(160deg, #020617 0%, #0f172a 55%, #111827 100%)',
    overlay: 'dark',
  },
  {
    id: 'ember',
    name: 'Ember',
    description: 'Brand glow',
    kind: 'css',
    background:
      'radial-gradient(900px 480px at 0% 0%, rgba(192,0,0,0.42), transparent 55%), radial-gradient(800px 420px at 100% 100%, rgba(249,157,28,0.28), transparent 50%), linear-gradient(145deg, #1a0606 0%, #4a0a0a 48%, #0a0a0a 100%)',
    overlay: 'dark',
  },
];

export const WALLPAPER_PRESET_IDS = WALLPAPER_PRESETS.map((item) => item.id);

export function getWallpaperPreset(id?: string | null) {
  if (!id) {
    return undefined;
  }
  return WALLPAPER_PRESETS.find((item) => item.id === id);
}

export function isWallpaperPresetId(id: string): boolean {
  return WALLPAPER_PRESET_IDS.includes(id);
}

export function normalizeWallpaperPreference(
  value: unknown,
): WallpaperPreference {
  if (!value || typeof value !== 'object') {
    return { ...DEFAULT_WALLPAPER_PREFERENCE };
  }

  const raw = value as Record<string, unknown>;
  const source = WALLPAPER_SOURCES.includes(raw['source'] as WallpaperSource)
    ? (raw['source'] as WallpaperSource)
    : 'none';
  const presetId =
    typeof raw['presetId'] === 'string' && isWallpaperPresetId(raw['presetId'])
      ? raw['presetId']
      : null;
  const customUrl =
    typeof raw['customUrl'] === 'string' && raw['customUrl'].trim()
      ? raw['customUrl'].trim()
      : null;

  if (source === 'preset' && !presetId) {
    return { ...DEFAULT_WALLPAPER_PREFERENCE };
  }

  if (source === 'custom' && !customUrl) {
    return { ...DEFAULT_WALLPAPER_PREFERENCE };
  }

  return { source, presetId, customUrl };
}

export function normalizeUiPreferences(value: unknown): UiPreferences {
  const raw =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {};
  return {
    wallpaper: normalizeWallpaperPreference(raw['wallpaper'] ?? raw),
  };
}

export function wallpaperIsActive(preference: WallpaperPreference): boolean {
  return preference.source === 'preset' || preference.source === 'custom';
}
