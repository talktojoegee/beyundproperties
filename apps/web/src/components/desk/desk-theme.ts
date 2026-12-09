'use client';

import { create } from 'zustand';

const STORAGE_KEY = 'beyund-desk-theme';

export type DeskThemeMode = 'light' | 'dark';

type DeskThemeState = {
  mode: DeskThemeMode;
  hydrated: boolean;
  hydrate: () => void;
  setMode: (mode: DeskThemeMode) => void;
  toggle: () => void;
};

function readStoredMode(): DeskThemeMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export const useDeskTheme = create<DeskThemeState>((set, get) => ({
  mode: 'light',
  hydrated: false,
  hydrate: () => {
    if (get().hydrated || typeof window === 'undefined') return;
    set({ mode: readStoredMode(), hydrated: true });
  },
  setMode: (mode) => {
    set({ mode });
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* ignore */
    }
  },
  toggle: () => {
    const next = get().mode === 'dark' ? 'light' : 'dark';
    get().setMode(next);
  },
}));

export function deskThemeClass(mode: DeskThemeMode) {
  return mode === 'dark' ? 'desk-dark' : '';
}
