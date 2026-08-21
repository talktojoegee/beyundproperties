'use client';

import type { LogisticsPublicTrackingDto } from '@saas/types';
import { Button, Card, CardBody, Input } from '@saas/ui';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { publicApiRequest } from '../../lib/public-api';

export default function TrackLookupPage() {
  const router = useRouter();
  const [trackingNumber, setTrackingNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const value = trackingNumber.trim();
    if (value.length < 4) {
      setError('Enter a valid tracking number');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await publicApiRequest<LogisticsPublicTrackingDto>(
        `/public/logistics/track/${encodeURIComponent(value)}`,
      );
      router.push(`/track/${encodeURIComponent(value)}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Tracking number not found',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16 dark:bg-slate-950">
      <div className="mx-auto max-w-lg">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Track your parcel
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Enter your tracking number to see delivery status and timeline.
        </p>
        <Card className="mt-8">
          <CardBody>
            <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
              <Input
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. LGS-20260820-000001"
              />
              {error ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Looking up…' : 'Track parcel'}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}
