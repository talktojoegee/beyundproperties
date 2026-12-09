'use client';

import {
  DEFAULT_WALLPAPER_PREFERENCE,
  getWallpaperPreset,
  normalizeUiPreferences,
  WALLPAPER_STORAGE_KEY,
  wallpaperIsActive,
  type UiPreferences,
  type WallpaperPreference,
} from '@saas/constants';
import { useUpdateUiPreferences, useUploadWallpaper } from '@saas/hooks';
import { useAuth } from '@saas/web-auth';
import { useAuthStore, syncAuthToStorage } from '@saas/stores';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

interface WallpaperContextValue {
  preference: WallpaperPreference;
  hasWallpaper: boolean;
  overlay: 'light' | 'dark' | null;
  shellStyle: CSSProperties | undefined;
  busy: boolean;
  error: string | null;
  applyWallpaper: (preference: WallpaperPreference) => Promise<void>;
  uploadWallpaper: (file: File) => Promise<void>;
  clearError: () => void;
}

const WallpaperContext = createContext<WallpaperContextValue | undefined>(
  undefined,
);

function readStoredPreference(): WallpaperPreference {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_WALLPAPER_PREFERENCE };
  }
  try {
    const raw = window.localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_WALLPAPER_PREFERENCE };
    }
    return normalizeUiPreferences(JSON.parse(raw)).wallpaper;
  } catch {
    return { ...DEFAULT_WALLPAPER_PREFERENCE };
  }
}

function persistPreference(preference: WallpaperPreference) {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(
    WALLPAPER_STORAGE_KEY,
    JSON.stringify({ wallpaper: preference }),
  );
}

export function resolveWallpaperUrl(url: string): string {
  const value = url.trim();
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:') ||
    value.startsWith('blob:')
  ) {
    return value;
  }

  const apiBase =
    process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return value.startsWith('/') ? `${origin}${value}` : `${origin}/${value}`;
}

export function getWallpaperShellStyle(
  preference: WallpaperPreference,
): CSSProperties | undefined {
  if (preference.source === 'custom' && preference.customUrl) {
    return {
      backgroundImage: `url("${resolveWallpaperUrl(preference.customUrl)}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'fixed',
    };
  }

  if (preference.source === 'preset' && preference.presetId) {
    const preset = getWallpaperPreset(preference.presetId);
    if (!preset) {
      return undefined;
    }
    if (preset.kind === 'image' && preset.src) {
      return {
        backgroundImage: `url("${preset.src}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      };
    }
    if (preset.kind === 'css' && preset.background) {
      return {
        background: preset.background,
        backgroundAttachment: 'fixed',
      };
    }
  }

  return undefined;
}

export function getWallpaperOverlay(
  preference: WallpaperPreference,
): 'light' | 'dark' | null {
  if (preference.source === 'custom') {
    return 'dark';
  }
  if (preference.source === 'preset' && preference.presetId) {
    return getWallpaperPreset(preference.presetId)?.overlay ?? 'dark';
  }
  return null;
}

export function WallpaperProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const updatePreferences = useUpdateUiPreferences();
  const uploadMutation = useUploadWallpaper();
  const [preference, setPreference] =
    useState<WallpaperPreference>(readStoredPreference);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = readStoredPreference();
    const fromUser = user?.uiPreferences
      ? normalizeUiPreferences(user.uiPreferences).wallpaper
      : null;
    setPreference(fromUser ?? stored);
  }, [user?.id, user?.uiPreferences]);

  const commit = useCallback(
    (next: WallpaperPreference, uiPreferences?: UiPreferences) => {
      setPreference(next);
      persistPreference(next);
      const preferences = uiPreferences ?? { wallpaper: next };
      useAuthStore.getState().updateUser({ uiPreferences: preferences });
      syncAuthToStorage();
    },
    [],
  );

  const applyWallpaper = useCallback(
    async (next: WallpaperPreference) => {
      setError(null);
      const previous = preference;
      commit(next);
      try {
        const result = await updatePreferences.mutateAsync({
          wallpaper: next,
        });
        commit(result.uiPreferences.wallpaper, result.uiPreferences);
      } catch (err) {
        commit(previous);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not save wallpaper preference.',
        );
        throw err;
      }
    },
    [commit, preference, updatePreferences],
  );

  const uploadWallpaper = useCallback(
    async (file: File) => {
      setError(null);
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        const message = 'Wallpaper must be a JPEG, PNG, or WebP image.';
        setError(message);
        throw new Error(message);
      }
      if (file.size > 5 * 1024 * 1024) {
        const message = 'Wallpaper must be 5MB or smaller.';
        setError(message);
        throw new Error(message);
      }
      try {
        const result = await uploadMutation.mutateAsync(file);
        commit(result.uiPreferences.wallpaper, result.uiPreferences);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not upload wallpaper. Use JPEG, PNG, or WebP up to 5MB.',
        );
        throw err;
      }
    },
    [commit, uploadMutation],
  );

  const value = useMemo<WallpaperContextValue>(
    () => ({
      preference,
      hasWallpaper: wallpaperIsActive(preference),
      overlay: getWallpaperOverlay(preference),
      shellStyle: getWallpaperShellStyle(preference),
      busy: updatePreferences.isPending || uploadMutation.isPending,
      error,
      applyWallpaper,
      uploadWallpaper,
      clearError: () => setError(null),
    }),
    [
      applyWallpaper,
      error,
      preference,
      updatePreferences.isPending,
      uploadMutation.isPending,
      uploadWallpaper,
    ],
  );

  return (
    <WallpaperContext.Provider value={value}>
      {children}
    </WallpaperContext.Provider>
  );
}

export function useWallpaper() {
  const ctx = useContext(WallpaperContext);
  if (!ctx) {
    throw new Error('useWallpaper must be used within WallpaperProvider');
  }
  return ctx;
}
