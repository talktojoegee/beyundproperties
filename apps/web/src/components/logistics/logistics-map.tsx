'use client';

import { useEffect, useId, useRef } from 'react';

export type LogisticsMapPoint = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  kind?: string;
};

type LeafletMap = {
  remove: () => void;
  fitBounds: (
    bounds: unknown,
    options?: { padding?: [number, number] },
  ) => void;
  setView: (center: [number, number], zoom: number) => void;
};

type LeafletNamespace = {
  map: (
    el: HTMLElement,
    opts?: { scrollWheelZoom?: boolean },
  ) => LeafletMap & {
    addLayer: (layer: unknown) => void;
  };
  tileLayer: (
    url: string,
    opts?: { attribution?: string; maxZoom?: number },
  ) => { addTo: (map: unknown) => void };
  marker: (
    latlng: [number, number],
    opts?: { title?: string },
  ) => {
    addTo: (map: unknown) => unknown;
    bindPopup: (html: string) => { openPopup: () => void };
  };
  latLngBounds: (latlngs: [number, number][]) => unknown;
  Icon: {
    Default: {
      prototype: Record<string, unknown>;
      mergeOptions: (opts: Record<string, string>) => void;
    };
  };
};

declare global {
  interface Window {
    L?: LeafletNamespace;
  }
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

function loadLeaflet(): Promise<LeafletNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Leaflet requires a browser'));
  }
  if (window.L) return Promise.resolve(window.L);

  if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = LEAFLET_CSS;
    document.head.appendChild(link);
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.L) resolve(window.L);
        else reject(new Error('Leaflet failed to load'));
      });
      return;
    }
    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => {
      if (window.L) {
        // Fix default marker icons when loaded from CDN
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (window.L.Icon.Default.prototype as any)._getIconUrl;
        window.L.Icon.Default.mergeOptions({
          iconRetinaUrl:
            'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
          iconUrl:
            'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          shadowUrl:
            'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });
        resolve(window.L);
      } else reject(new Error('Leaflet failed to load'));
    };
    script.onerror = () => reject(new Error('Failed to load Leaflet script'));
    document.body.appendChild(script);
  });
}

export function LogisticsMap({
  markers,
  center,
  zoom = 6,
  className,
  height = 320,
}: {
  markers: LogisticsMapPoint[];
  center?: { lat: number; lng: number };
  zoom?: number;
  className?: string;
  height?: number;
}) {
  const reactId = useId();
  const mapId = `logistics-map-${reactId.replace(/:/g, '')}`;
  const mapRef = useRef<LeafletMap | null>(null);

  useEffect(() => {
    let cancelled = false;

    void loadLeaflet()
      .then((L) => {
        if (cancelled) return;
        const el = document.getElementById(mapId);
        if (!el) return;

        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        const defaultCenter: [number, number] = center
          ? [center.lat, center.lng]
          : markers[0]
            ? [markers[0].lat, markers[0].lng]
            : [9.082, 8.6753];

        const map = L.map(el, { scrollWheelZoom: false });
        map.setView(defaultCenter, zoom);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        const latlngs: [number, number][] = [];
        for (const marker of markers) {
          const m = L.marker([marker.lat, marker.lng], {
            title: marker.label,
          }).addTo(map);
          m.bindPopup(
            `<strong>${escapeHtml(marker.label)}</strong>${
              marker.kind ? `<br/><span>${escapeHtml(marker.kind)}</span>` : ''
            }`,
          );
          latlngs.push([marker.lat, marker.lng]);
        }

        if (latlngs.length > 1) {
          map.fitBounds(L.latLngBounds(latlngs), { padding: [36, 36] });
        } else if (latlngs.length === 1) {
          map.setView(latlngs[0], Math.max(zoom, 13));
        }

        mapRef.current = map;
      })
      .catch(() => {
        /* map stays empty; parent can show fallback text */
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [mapId, markers, center, zoom]);

  if (markers.length === 0 && !center) {
    return (
      <div
        className={
          className ??
          'flex items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40'
        }
        style={{ height }}
      >
        No map coordinates available
      </div>
    );
  }

  return (
    <div
      id={mapId}
      className={
        className ??
        'overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800'
      }
      style={{ height, width: '100%', zIndex: 0 }}
    />
  );
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
