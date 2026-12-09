'use client';

import { create } from 'zustand';

const STORAGE_KEY = 'beyund-saved-homes';

type SavedHomesState = {
  saved: string[];
  hydrated: boolean;
  hydrate: () => void;
  toggleSaved: (slug: string) => void;
};

export const useSavedHomes = create<SavedHomesState>((set, get) => ({
  saved: [],
  hydrated: false,
  hydrate: () => {
    if (get().hydrated || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      set({
        saved: Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === 'string')
          : [],
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },
  toggleSaved: (slug) => {
    const current = get().saved;
    const saved = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current, slug];
    set({ saved });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  },
}));
