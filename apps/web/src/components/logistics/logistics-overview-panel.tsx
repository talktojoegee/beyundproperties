'use client';

import { getLogisticsStatusLabel } from '@saas/constants';
import { useLogisticsOverview, useLogisticsShipments } from '@saas/hooks';
import { Card, CardBody, Button } from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';
import { LogisticsShell } from './logistics-shell';
import { LogisticsOverviewCharts } from './logistics-overview-charts';

const money = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function formatMoney(value: number | undefined | null) {
  return money.format(value ?? 0);
}

function MetricCell({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  href?: string;
}) {
  const body = (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
  if (!href) return body;
  return (
    <Link href={href} className="block transition hover:opacity-80">
      {body}
    </Link>
  );
}

export function LogisticsOverviewPanel() {
  const { data, isLoading } = useLogisticsOverview();
  const [revenuePage, setRevenuePage] = useState(1);
  const { data: attention, isLoading: attentionLoading } =
    useLogisticsShipments({
      page: 1,
      limit: 15,
      status: 'delivery_failed',
    });
  const { data: attempted } = useLogisticsShipments({
    page: 1,
    limit: 10,
    status: 'delivery_attempted',
  });
  const { data: recentRevenue } = useLogisticsShipments({
    page: revenuePage,
    limit: 10,
    status: 'delivered',
  });

  const attentionRows = [
    ...(attention?.data ?? []),
    ...(attempted?.data ?? []),
  ].slice(0, 15);

  const statusRows = data
    ? Object.entries(data.byStatus)
        .sort((a, b) => b[1] - a[1])
        .map(([status, count]) => ({ status, count }))
    : [];

  return (
    <LogisticsShell
      title="Logistics"
      description="Control tower — exceptions first, then revenue, COD float, and network capacity."
      action={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/logistics/dispatch"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Open dispatch
          </Link>
          <Link
            href="/dashboard/logistics/shipments/new"
            className="inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
          >
            Create shipment
          </Link>
        </div>
      }
    >
      {isLoading || !data ? (
        <p className="text-sm text-slate-500">Loading overview…</p>
      ) : (
        <div className="space-y-5">
          <LogisticsOverviewCharts data={data} />

          {/* Attention queue — table on top of card */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Attention queue
                </h2>
                <p className="text-xs text-slate-500">
                  Failed and attempted deliveries that need ops action
                </p>
              </div>
              <Link
                href="/dashboard/logistics/dispatch"
                className="text-sm font-medium text-brand-600 hover:underline"
              >
                Go to dispatch
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Tracking</th>
                    <th className="px-4 py-2.5">Recipient</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Rider</th>
                    <th className="px-4 py-2.5">COD</th>
                    <th className="px-4 py-2.5">Fee</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {attentionLoading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-slate-500">
                        Loading exceptions…
                      </td>
                    </tr>
                  ) : attentionRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-slate-500">
                        No failed or attempted deliveries in queue.
                      </td>
                    </tr>
                  ) : (
                    attentionRows.map((row, index) => (
                      <tr
                        key={row.id}
                        className="border-t border-slate-100 dark:border-slate-800"
                      >
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {row.trackingNumber}
                        </td>
                        <td className="px-4 py-3">{row.recipient.name}</td>
                        <td className="px-4 py-3">
                          {getLogisticsStatusLabel(row.status)}
                        </td>
                        <td className="px-4 py-3">
                          {row.assignedRider?.fullName ?? '—'}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {row.codAmount > 0 ? formatMoney(row.codAmount) : '—'}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {formatMoney(row.deliveryFee)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/dashboard/logistics/shipments/${row.id}`}
                            className="font-medium text-brand-600 hover:underline"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Revenue ledger — table on top of card */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Revenue ledger (delivered)
                </h2>
                <p className="text-xs text-slate-500">
                  Delivery fee + insurance on completed consignments. COD is
                  float, not fee revenue.
                </p>
              </div>
              <Link
                href="/dashboard/logistics/shipments?status=delivered"
                className="text-sm font-medium text-brand-600 hover:underline"
              >
                All delivered
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Tracking</th>
                    <th className="px-4 py-2.5">Delivery fee</th>
                    <th className="px-4 py-2.5">Insurance</th>
                    <th className="px-4 py-2.5">COD collected</th>
                    <th className="px-4 py-2.5">Rider</th>
                    <th className="px-4 py-2.5">Zone</th>
                  </tr>
                </thead>
                <tbody>
                  {(recentRevenue?.data ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-slate-500">
                        No delivered shipments yet.
                      </td>
                    </tr>
                  ) : (
                    (recentRevenue?.data ?? []).map((row, index) => (
                      <tr
                        key={row.id}
                        className="border-t border-slate-100 dark:border-slate-800"
                      >
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {(revenuePage - 1) * 10 + index + 1}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/dashboard/logistics/shipments/${row.id}`}
                            className="font-mono text-xs font-medium text-brand-600 hover:underline"
                          >
                            {row.trackingNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {formatMoney(row.deliveryFee)}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {formatMoney(row.insuranceFee)}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {row.codCollectedAmount > 0
                            ? formatMoney(row.codCollectedAmount)
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {row.assignedRider ? (
                            <Link
                              href={`/dashboard/logistics/riders/${row.assignedRider.id}`}
                              className="hover:underline"
                            >
                              {row.assignedRider.fullName}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {row.destinationZone?.name ?? '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {recentRevenue?.meta ? (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 dark:border-slate-800">
                <p className="text-xs text-slate-500">
                  Page {recentRevenue.meta.page} of{' '}
                  {recentRevenue.meta.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={revenuePage <= 1}
                    onClick={() => setRevenuePage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      revenuePage >= (recentRevenue.meta.totalPages || 1)
                    }
                    onClick={() => setRevenuePage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
            <div className="grid gap-4 border-t border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCell
                label="Fee revenue"
                value={formatMoney(data.revenue)}
                hint={`${formatMoney(data.deliveryFeeRevenue)} delivery · ${formatMoney(data.insuranceFeeRevenue)} insurance`}
              />
              <MetricCell
                label="COD pending"
                value={formatMoney(data.codPendingAmount)}
                hint={`${data.codPending} consignments`}
                href="/dashboard/logistics/cod"
              />
              <MetricCell
                label="COD with riders"
                value={formatMoney(data.codOutstandingHeld)}
                hint="Collected & not yet remitted/settled"
                href="/dashboard/logistics/cod"
              />
              <MetricCell
                label="Commissions unpaid"
                value={formatMoney(
                  data.commissionPendingAmount + data.commissionApprovedAmount,
                )}
                hint={`${formatMoney(data.commissionPaidAmount)} already paid`}
                href="/dashboard/logistics/commissions"
              />
            </div>
          </Card>

          {/* Pipeline + network */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pipeline by status
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                    <tr>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statusRows.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="px-4 py-8 text-slate-500">
                          No shipments yet.{' '}
                          <Link
                            href="/dashboard/logistics/shipments/new"
                            className="font-medium text-brand-600"
                          >
                            Create first shipment
                          </Link>
                        </td>
                      </tr>
                    ) : (
                      statusRows.map((row) => (
                        <tr
                          key={row.status}
                          className="border-t border-slate-100 dark:border-slate-800"
                        >
                          <td className="px-4 py-2.5">
                            {getLogisticsStatusLabel(row.status)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                            {row.count}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="grid gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800 sm:grid-cols-3">
                <MetricCell
                  label="Pending pickup"
                  value={String(data.pendingPickup)}
                  href="/dashboard/logistics/shipments"
                />
                <MetricCell label="In transit" value={String(data.inTransit)} />
                <MetricCell
                  label="Out for delivery"
                  value={String(data.outForDelivery)}
                />
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Network capacity
                </h2>
              </div>
              <CardBody className="grid gap-4 sm:grid-cols-3">
                <MetricCell
                  label="Active riders"
                  value={String(data.activeRiders)}
                  href="/dashboard/logistics/riders"
                />
                <MetricCell
                  label="Active hubs"
                  value={String(data.activeHubs)}
                  href="/dashboard/logistics/hubs"
                />
                <MetricCell
                  label="Active zones"
                  value={String(data.activeZones)}
                  href="/dashboard/logistics/zones"
                />
              </CardBody>
              <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
                COD float moves collection → remittance → settlement on the COD
                desk. Settled to date: {formatMoney(data.codSettledAmount)}.
              </div>
            </Card>
          </div>
        </div>
      )}
    </LogisticsShell>
  );
}
