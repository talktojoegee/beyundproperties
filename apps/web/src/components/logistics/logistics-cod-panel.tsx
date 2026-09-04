'use client';

import {
  LOGISTICS_COD_PAYMENT_METHODS,
  LOGISTICS_COD_PAYMENT_METHOD_LABELS,
  LOGISTICS_COD_STATUSES,
  LOGISTICS_COD_STATUS_LABELS,
} from '@saas/constants';
import {
  useCollectLogisticsCod,
  useLogisticsCodOverview,
  useLogisticsCodShipments,
  useRemitLogisticsCod,
  useSettleLogisticsCod,
} from '@saas/hooks';
import { Button, Card, CardBody, Input } from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';
import { LogisticsShell } from './logistics-shell';

export function LogisticsCodPanel() {
  const [status, setStatus] = useState('collected');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data: overview } = useLogisticsCodOverview();
  const { data, isLoading } = useLogisticsCodShipments({
    page,
    limit: 20,
    search: search || undefined,
    codStatus: status || undefined,
  });
  const collect = useCollectLogisticsCod();
  const remit = useRemitLogisticsCod();
  const settle = useSettleLogisticsCod();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(
    id: string,
    action: 'collect' | 'remit' | 'settle',
    amount?: number,
  ) {
    setBusyId(id);
    setError(null);
    try {
      if (action === 'collect') {
        await collect.mutateAsync({
          id,
          input: {
            amount: amount ?? 0,
            paymentMethod: 'cash',
          },
        });
      } else if (action === 'remit') {
        await remit.mutateAsync({
          id,
          input: { amount: amount ?? 0, paymentMethod: 'cash' },
        });
      } else {
        await settle.mutateAsync({ id, input: {} });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'COD action failed');
    } finally {
      setBusyId(null);
    }
  }

  const kpis = [
    {
      label: 'Pending',
      value: overview?.pendingAmount ?? 0,
      count: overview?.pendingCount ?? 0,
      hint: 'Awaiting collection',
      tone: 'amber' as const,
    },
    {
      label: 'With riders',
      value: overview?.outstandingHeld ?? 0,
      count: overview?.collectedCount ?? 0,
      hint: 'Collected, not remitted',
      tone: 'orange' as const,
    },
    {
      label: 'Collected open',
      value: overview?.collectedAmount ?? 0,
      count: overview?.collectedCount ?? 0,
      hint: 'Ready to remit / settle',
      tone: 'sky' as const,
    },
    {
      label: 'Settled',
      value: overview?.settledAmount ?? 0,
      count: overview?.settledCount ?? 0,
      hint: 'Books closed',
      tone: 'emerald' as const,
    },
  ];

  const toneClass: Record<(typeof kpis)[number]['tone'], string> = {
    amber:
      'border-amber-200 bg-gradient-to-br from-amber-50 to-white dark:border-amber-900 dark:from-amber-950/40 dark:to-slate-950',
    orange:
      'border-orange-200 bg-gradient-to-br from-orange-50 to-white dark:border-orange-900 dark:from-orange-950/40 dark:to-slate-950',
    sky: 'border-sky-200 bg-gradient-to-br from-sky-50 to-white dark:border-sky-900 dark:from-sky-950/40 dark:to-slate-950',
    emerald:
      'border-emerald-200 bg-gradient-to-br from-emerald-50 to-white dark:border-emerald-900 dark:from-emerald-950/40 dark:to-slate-950',
  };

  return (
    <LogisticsShell
      title="COD reconciliation"
      description="Track cash-on-delivery collections, remittances, and settlement."
    >
      <Card className="mb-4 border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30">
        <CardBody className="space-y-1 text-sm text-amber-950 dark:text-amber-100">
          <p className="font-semibold">How remittance works</p>
          <ol className="list-decimal space-y-1 pl-4">
            <li>
              <strong>Collect</strong> — rider takes cash from the customer
              (status becomes Collected; money is “With riders”).
            </li>
            <li>
              <strong>Remit</strong> — rider hands cash to the office (reduces
              “With riders”). Optional if you settle next.
            </li>
            <li>
              <strong>Settle</strong> — finance closes the books. This also
              clears any remaining rider float automatically.
            </li>
          </ol>
          <p className="text-xs opacity-90">
            Filter to “Collected” to remit. Settled consignments no longer count
            as held by riders.
          </p>
        </CardBody>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className={toneClass[kpi.tone]}>
            <CardBody>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {kpi.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                ₦{kpi.value.toLocaleString()}
              </p>
              <p className="text-xs text-slate-500">
                {kpi.count != null ? `${kpi.count} shipments · ` : ''}
                {kpi.hint}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <div className="min-w-[220px] flex-1">
          <Input
            placeholder="Search tracking / recipient…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All COD statuses</option>
          {LOGISTICS_COD_STATUSES.filter((s) => s !== 'not_applicable').map(
            (item) => (
              <option key={item} value={item}>
                {LOGISTICS_COD_STATUS_LABELS[item]}
              </option>
            ),
          )}
        </select>
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}

      {isLoading ? (
        <p className="mt-4 text-sm text-slate-500">Loading COD shipments…</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Shipment</th>
                <th className="px-4 py-3">COD</th>
                <th className="px-4 py-3">Collected</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((row, index) => {
                const remaining = Math.max(
                  0,
                  row.codAmount - row.codCollectedAmount,
                );
                return (
                  <tr
                    key={row.id}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="px-4 py-3 tabular-nums text-slate-500">
                      {(page - 1) * 20 + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/logistics/shipments/${row.id}`}
                        className="font-mono text-xs text-brand-700 hover:underline dark:text-brand-300"
                      >
                        {row.trackingNumber}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {row.recipientName}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      ₦{row.codAmount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      ₦{row.codCollectedAmount.toLocaleString()}
                      {row.codPaymentMethod
                        ? ` · ${LOGISTICS_COD_PAYMENT_METHOD_LABELS[row.codPaymentMethod as (typeof LOGISTICS_COD_PAYMENT_METHODS)[number]] ?? row.codPaymentMethod}`
                        : ''}
                    </td>
                    <td className="px-4 py-3">
                      {LOGISTICS_COD_STATUS_LABELS[
                        row.codStatus as (typeof LOGISTICS_COD_STATUSES)[number]
                      ] ?? row.codStatus}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {remaining > 0 &&
                        ['pending', 'assigned', 'partially_collected'].includes(
                          row.codStatus,
                        ) ? (
                          <Button
                            type="button"
                            variant="outline"
                            disabled={busyId === row.id}
                            onClick={() =>
                              void run(row.id, 'collect', remaining)
                            }
                          >
                            Collect
                          </Button>
                        ) : null}
                        {row.codCollectedAmount > 0 &&
                        ['collected', 'partially_collected'].includes(
                          row.codStatus,
                        ) ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={busyId === row.id}
                              onClick={() =>
                                void run(
                                  row.id,
                                  'remit',
                                  row.codCollectedAmount,
                                )
                              }
                            >
                              Remit
                            </Button>
                            <Button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() => void run(row.id, 'settle')}
                            >
                              Settle
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {(data?.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No COD shipments found for this filter. Try “Collected” to
                    remit cash held by riders.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
      {data?.meta ? (
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Page {data.meta.page} of {data.meta.totalPages} · {data.meta.total}{' '}
            total
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= data.meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </LogisticsShell>
  );
}
