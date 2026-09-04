'use client';

import {
  LOGISTICS_DELIVERY_RUN_STATUSES,
  LOGISTICS_DELIVERY_RUN_STATUS_LABELS,
} from '@saas/constants';
import {
  useCompleteLogisticsDeliveryRun,
  useLogisticsDeliveryRuns,
  useStartLogisticsDeliveryRun,
} from '@saas/hooks';
import { Button, Input } from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsRunsPanel() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { data, isLoading } = useLogisticsDeliveryRuns({
    page: 1,
    limit: 50,
    search: search || undefined,
    status: status || undefined,
  });
  const startRun = useStartLogisticsDeliveryRun();
  const completeRun = useCompleteLogisticsDeliveryRun();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAction(id: string, action: 'start' | 'complete') {
    setBusyId(id);
    setError(null);
    try {
      if (action === 'start') await startRun.mutateAsync(id);
      else await completeRun.mutateAsync(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <LogisticsShell
      title="Delivery runs"
      description="Grouped rider routes for pickup and last-mile delivery."
      action={
        <Link
          href="/dashboard/logistics/dispatch"
          className="rounded-xl bg-brand-600 px-3 py-2 text-sm font-medium text-white"
        >
          Build from dispatch
        </Link>
      }
    >
      <div className="mb-3 flex flex-wrap gap-3">
        <div className="min-w-[220px] flex-1">
          <Input
            placeholder="Search run number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All statuses</option>
          {LOGISTICS_DELIVERY_RUN_STATUSES.map((item) => (
            <option key={item} value={item}>
              {LOGISTICS_DELIVERY_RUN_STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </div>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading runs…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Run</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Rider</th>
                <th className="px-4 py-3">Shipments</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((run, index) => (
                <tr
                  key={run.id}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <td className="px-4 py-3 tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-medium">
                      {run.runNumber}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(run.createdAt).toLocaleString()}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {LOGISTICS_DELIVERY_RUN_STATUS_LABELS[
                      run.status as (typeof LOGISTICS_DELIVERY_RUN_STATUSES)[number]
                    ] ?? run.status}
                  </td>
                  <td className="px-4 py-3">
                    {run.rider?.fullName ?? 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {run.shipmentCount}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {run.status === 'draft' || run.status === 'assigned' ? (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busyId === run.id}
                          onClick={() => void runAction(run.id, 'start')}
                        >
                          Start
                        </Button>
                      ) : null}
                      {run.status === 'in_progress' ? (
                        <Button
                          type="button"
                          disabled={busyId === run.id}
                          onClick={() => void runAction(run.id, 'complete')}
                        >
                          Complete
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {(data?.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No delivery runs yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </LogisticsShell>
  );
}
