'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'beyund-portal-seen-invoices';
const CHANGE_EVENT = 'beyund-portal-invoices-seen';
const EMPTY = new Set<string>();

type SeenStore = Record<string, string[]>;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw() {
  return window.localStorage.getItem(STORAGE_KEY) ?? '';
}

function readStore(): SeenStore {
  try {
    const parsed = JSON.parse(readRaw() || '{}') as SeenStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function useSeenInvoiceIds(residentId?: string | null) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '');
  if (!residentId || !raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw) as SeenStore;
    const ids = parsed[residentId];
    return ids?.length ? new Set(ids) : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function markInvoicesSeen(residentId: string, ids: string[]) {
  if (!ids.length) return;
  const store = readStore();
  const current = new Set(store[residentId] ?? []);
  let changed = false;
  for (const id of ids) {
    if (current.has(id)) continue;
    current.add(id);
    changed = true;
  }
  if (!changed) return;
  store[residentId] = [...current];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
