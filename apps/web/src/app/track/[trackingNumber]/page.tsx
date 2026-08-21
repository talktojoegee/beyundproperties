'use client';

import type { LogisticsPublicTrackingDto } from '@saas/types';
import { Card, CardBody } from '@saas/ui';
import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LogisticsMap } from '../../../components/logistics/logistics-map';
import { LogisticsTrackingTimeline } from '../../../components/logistics/logistics-tracking-timeline';
import { publicApiRequest } from '../../../lib/public-api';

export default function TrackParcelPage({
  params,
}: {
  params: Promise<{ trackingNumber: string }>;
}) {
  const { trackingNumber: raw } = use(params);
  const trackingNumber = decodeURIComponent(raw);
  const [data, setData] = useState<LogisticsPublicTrackingDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void publicApiRequest<LogisticsPublicTrackingDto>(
      `/public/logistics/track/${encodeURIComponent(trackingNumber)}`,
    )
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Not found');
          setData(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trackingNumber]);

  const timelineEvents = useMemo(
    () =>
      (data?.events ?? []).map((event, index) => ({
        id: `${event.createdAt}-${event.status}-${index}`,
        newStatus: event.status,
        location: event.location,
        notes: event.notes,
        createdAt: event.createdAt,
      })),
    [data?.events],
  );

  const primary =
    data?.branding.primaryColor && data.branding.primaryColor.startsWith('#')
      ? data.branding.primaryColor
      : undefined;

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-white px-4 py-10 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
              Parcel tracking
            </p>
            <h1
              className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
              style={primary ? { color: primary } : undefined}
            >
              {data?.branding.tenantName ?? 'Shipment status'}
            </h1>
          </div>
          <Link
            href="/track"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-brand-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
          >
            Track another
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading tracking details…</p>
        ) : error ? (
          <Card>
            <CardBody>
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </CardBody>
          </Card>
        ) : data ? (
          <>
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div
                className="px-5 py-4 text-white"
                style={{
                  background:
                    primary ??
                    'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
                }}
              >
                <p className="font-mono text-lg font-semibold tracking-wide">
                  {data.trackingNumber}
                </p>
                <p className="mt-1 text-sm text-white/85">
                  {data.packageDescription || 'Parcel'}
                </p>
                <span className="mt-3 inline-flex rounded-full bg-white/20 px-3 py-1 text-sm font-semibold backdrop-blur">
                  {data.statusLabel}
                </span>
              </div>
              <div className="grid gap-4 p-5 text-sm sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-950/60">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Origin
                  </p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {data.origin ?? '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-950/60">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Destination
                  </p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {data.destination ?? '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-950/60">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Current location
                  </p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {data.currentLocation ?? '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-950/60">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Expected delivery
                  </p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {data.expectedDeliveryAt
                      ? new Date(data.expectedDeliveryAt).toLocaleString()
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {(data.originCoords || data.destinationCoords) && (
              <Card>
                <CardBody>
                  <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Route map
                  </h2>
                  <LogisticsMap
                    markers={[
                      ...(data.originCoords
                        ? [
                            {
                              id: 'origin',
                              lat: data.originCoords.lat,
                              lng: data.originCoords.lng,
                              label: data.origin ?? 'Origin',
                              kind: 'pickup',
                            },
                          ]
                        : []),
                      ...(data.destinationCoords
                        ? [
                            {
                              id: 'destination',
                              lat: data.destinationCoords.lat,
                              lng: data.destinationCoords.lng,
                              label: data.destination ?? 'Destination',
                              kind: 'delivery',
                            },
                          ]
                        : []),
                    ]}
                    height={280}
                  />
                </CardBody>
              </Card>
            )}

            <Card className="overflow-hidden">
              <CardBody>
                <div className="mb-4 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Tracking timeline
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Live status history for this parcel
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {timelineEvents.length} update
                    {timelineEvents.length === 1 ? '' : 's'}
                  </span>
                </div>
                <LogisticsTrackingTimeline events={timelineEvents} />
              </CardBody>
            </Card>

            {(data.branding.contactPhone || data.branding.contactEmail) && (
              <p className="text-center text-xs text-slate-500">
                Need help?
                {data.branding.contactPhone
                  ? ` Call ${data.branding.contactPhone}`
                  : ''}
                {data.branding.contactEmail
                  ? ` · ${data.branding.contactEmail}`
                  : ''}
              </p>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
