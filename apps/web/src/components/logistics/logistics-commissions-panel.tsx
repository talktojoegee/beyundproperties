'use client';

import {
  LOGISTICS_COMMISSION_STATUSES,
  LOGISTICS_COMMISSION_STATUS_LABELS,
  LOGISTICS_COMMISSION_TYPE_LABELS,
  type LogisticsCommissionStatus,
  type LogisticsCommissionType,
} from '@saas/constants';
import {
  useLogisticsCommissions,
  useUpdateLogisticsCommission,
} from '@saas/hooks';
import { Button, Input } from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsCommissionsPanel() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const { data, isLoading } = useLogisticsCommissions({
    page: 1,
    limit: 50,
    search: search || undefined,
    status: status || undefined,
  });
  const update = useUpdateLogisticsCommission();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setCommissionStatus(
    id: string,
    next: LogisticsCommissionStatus,
  ) {
    setBusyId(id);
    setError(null);
    try {
      await update.mutateAsync({ id, input: { status: next } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <LogisticsShell
      title="Rider commissions"
      description="Earnings accrued on successful deliveries."
    >
      <div className="mb-3 flex flex-wrap gap-3">
        <div className="min-w-[220px] flex-1">
          <Input
            placeholder="Search tracking…"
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
          {LOGISTICS_COMMISSION_STATUSES.map((item) => (
            <option key={item} value={item}>
              {LOGISTICS_COMMISSION_STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </div>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading commissions…</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Rider</th>
                <th className="px-4 py-3">Shipment</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((row, index) => (
                <tr
                  key={row.id}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <td className="px-4 py-3 tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {row.rider?.fullName ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/logistics/shipments/${row.shipmentId}`}
                      className="font-mono text-xs text-brand-700 hover:underline dark:text-brand-300"
                    >
                      {row.trackingNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    ₦{row.amount.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {LOGISTICS_COMMISSION_TYPE_LABELS[
                      row.commissionType as LogisticsCommissionType
                    ] ?? row.commissionType}
                  </td>
                  <td className="px-4 py-3">
                    {LOGISTICS_COMMISSION_STATUS_LABELS[
                      row.status as LogisticsCommissionStatus
                    ] ?? row.status}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {row.status === 'pending' ? (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busyId === row.id}
                          onClick={() =>
                            void setCommissionStatus(row.id, 'approved')
                          }
                        >
                          Approve
                        </Button>
                      ) : null}
                      {row.status === 'approved' || row.status === 'pending' ? (
                        <Button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() =>
                            void setCommissionStatus(row.id, 'paid')
                          }
                        >
                          Mark paid
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {(data?.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No commissions yet.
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
