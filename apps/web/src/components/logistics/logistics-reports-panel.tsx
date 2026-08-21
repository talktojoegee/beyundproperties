'use client';

import {
  getLogisticsStatusLabel,
  LOGISTICS_COD_STATUSES,
  LOGISTICS_COD_STATUS_LABELS,
  LOGISTICS_COMMISSION_STATUSES,
  LOGISTICS_COMMISSION_STATUS_LABELS,
  type LogisticsCodStatus,
  type LogisticsCommissionStatus,
} from '@saas/constants';
import {
  useLogisticsCodOverview,
  useLogisticsCodShipments,
  useLogisticsCommissions,
  useLogisticsOverview,
  useLogisticsRiders,
  useLogisticsShipments,
} from '@saas/hooks';
import { Button, Card, DatePicker, Input, Label } from '@saas/ui';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { buildCsv, downloadCsv } from '../../lib/csv-import';
import { LogisticsOverviewCharts } from './logistics-overview-charts';
import { LogisticsShell } from './logistics-shell';

const money = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

function formatMoney(value: number) {
  return money.format(value);
}

function toYmd(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfDayIso(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

function endOfDayIso(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

type ReportSection = 'operations' | 'revenue' | 'commissions' | 'cod';
type DatePreset = 'today' | '7d' | '30d' | 'month' | 'all' | 'custom';

const PRESETS: Array<{ key: DatePreset; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'month', label: 'This month' },
  { key: 'all', label: 'All time' },
];

function rangeForPreset(preset: DatePreset): { from: string; to: string } {
  const now = new Date();
  const today = toYmd(now);
  if (preset === 'today') return { from: today, to: today };
  if (preset === '7d') {
    const from = new Date(now);
    from.setDate(from.getDate() - 6);
    return { from: toYmd(from), to: today };
  }
  if (preset === '30d') {
    const from = new Date(now);
    from.setDate(from.getDate() - 29);
    return { from: toYmd(from), to: today };
  }
  if (preset === 'month') {
    return {
      from: toYmd(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: today,
    };
  }
  return { from: '', to: '' };
}

export function LogisticsReportsPanel({
  section = 'operations',
}: {
  section?: ReportSection;
}) {
  const [preset, setPreset] = useState<DatePreset>('30d');
  const initialRange = rangeForPreset('30d');
  const [dateFrom, setDateFrom] = useState(initialRange.from);
  const [dateTo, setDateTo] = useState(initialRange.to);
  const [riderId, setRiderId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const limit = 25;

  useEffect(() => {
    setPage(1);
  }, [section, preset, dateFrom, dateTo, riderId, search, statusFilter]);

  useEffect(() => {
    setSearch('');
    setStatusFilter('');
    setPage(1);
  }, [section]);

  const dateParams = useMemo(() => {
    if (preset === 'all' || (!dateFrom && !dateTo)) {
      return { dateFrom: undefined, dateTo: undefined };
    }
    return {
      dateFrom: dateFrom ? startOfDayIso(dateFrom) : undefined,
      dateTo: dateTo ? endOfDayIso(dateTo) : undefined,
    };
  }, [preset, dateFrom, dateTo]);

  const sharedFilters = {
    ...dateParams,
    riderId: riderId || undefined,
  };

  const { data: ridersData } = useLogisticsRiders({ page: 1, limit: 100 });
  const { data: overview, isLoading: overviewLoading } = useLogisticsOverview(
    sharedFilters,
    section === 'operations' ||
      section === 'revenue' ||
      section === 'commissions',
  );
  const { data: delivered, isLoading: revenueLoading } = useLogisticsShipments(
    {
      page,
      limit,
      status: 'delivered',
      search: search || undefined,
      ...sharedFilters,
    },
    section === 'revenue',
  );
  const { data: commissions, isLoading: commissionsLoading } =
    useLogisticsCommissions(
      {
        page,
        limit,
        search: search || undefined,
        status: statusFilter || undefined,
        ...sharedFilters,
      },
      section === 'commissions',
    );
  const { data: codOverview } = useLogisticsCodOverview(
    sharedFilters,
    section === 'cod',
  );
  const { data: codShipments, isLoading: codLoading } =
    useLogisticsCodShipments(
      {
        page,
        limit,
        search: search || undefined,
        codStatus: statusFilter || undefined,
        ...sharedFilters,
      },
      section === 'cod',
    );

  const title =
    section === 'revenue'
      ? 'Revenue report'
      : section === 'commissions'
        ? 'Commission report'
        : section === 'cod'
          ? 'COD report'
          : 'Operations report';

  const rangeLabel =
    preset === 'all'
      ? 'All time'
      : dateFrom && dateTo
        ? `${dateFrom} → ${dateTo}`
        : dateFrom
          ? `From ${dateFrom}`
          : dateTo
            ? `Until ${dateTo}`
            : 'Custom range';

  function applyPreset(next: DatePreset) {
    setPreset(next);
    if (next === 'custom') return;
    const range = rangeForPreset(next);
    setDateFrom(range.from);
    setDateTo(range.to);
  }

  function resetFilters() {
    applyPreset('30d');
    setRiderId('');
    setSearch('');
    setStatusFilter('');
    setPage(1);
  }

  function exportCsv() {
    if (section === 'operations' && overview) {
      const rows = Object.entries(overview.byStatus)
        .sort((a, b) => b[1] - a[1])
        .map(([status, count], index) => [
          String(index + 1),
          getLogisticsStatusLabel(status),
          String(count),
        ]);
      downloadCsv(
        `logistics-operations-${dateFrom || 'all'}-${dateTo || 'all'}.csv`,
        buildCsv(['#', 'Status', 'Count'], rows),
      );
      return;
    }
    if (section === 'revenue') {
      const rows = (delivered?.data ?? []).map((row, index) => [
        String((page - 1) * limit + index + 1),
        row.trackingNumber,
        String(row.deliveryFee),
        String(row.insuranceFee),
        String(row.deliveryFee + row.insuranceFee),
        row.assignedRider?.fullName ?? '',
      ]);
      downloadCsv(
        `logistics-revenue-${dateFrom || 'all'}-${dateTo || 'all'}.csv`,
        buildCsv(
          ['#', 'Tracking', 'Delivery fee', 'Insurance', 'Total', 'Rider'],
          rows,
        ),
      );
      return;
    }
    if (section === 'commissions') {
      const rows = (commissions?.data ?? []).map((row, index) => [
        String((page - 1) * limit + index + 1),
        row.rider?.fullName ?? '',
        row.trackingNumber,
        String(row.amount),
        row.status,
        new Date(row.earnedAt).toISOString(),
      ]);
      downloadCsv(
        `logistics-commissions-${dateFrom || 'all'}-${dateTo || 'all'}.csv`,
        buildCsv(
          ['#', 'Rider', 'Tracking', 'Amount', 'Status', 'Earned at'],
          rows,
        ),
      );
      return;
    }
    const rows = (codShipments?.data ?? []).map((row, index) => [
      String((page - 1) * limit + index + 1),
      row.trackingNumber,
      String(row.codAmount),
      String(row.codCollectedAmount),
      row.codStatus,
      row.assignedRider?.fullName ?? '',
    ]);
    downloadCsv(
      `logistics-cod-${dateFrom || 'all'}-${dateTo || 'all'}.csv`,
      buildCsv(['#', 'Tracking', 'Due', 'Collected', 'Status', 'Rider'], rows),
    );
  }

  const meta =
    section === 'revenue'
      ? delivered?.meta
      : section === 'commissions'
        ? commissions?.meta
        : section === 'cod'
          ? codShipments?.meta
          : undefined;

  return (
    <LogisticsShell
      title={title}
      description="Filter by date range, rider, and status — then export the visible report."
      action={
        <div className="flex flex-wrap gap-2 text-sm">
          {(
            [
              ['operations', 'Operations'],
              ['revenue', 'Revenue'],
              ['commissions', 'Commissions'],
              ['cod', 'COD'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={
                key === 'operations'
                  ? '/dashboard/logistics/reports'
                  : `/dashboard/logistics/reports/${key}`
              }
              className={`rounded-xl px-3 py-1.5 font-medium ${
                section === key
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      }
    >
      <Card className="mb-4">
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Report filters
              </p>
              <p className="text-xs text-slate-500">
                Active range: {rangeLabel}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={resetFilters}
              >
                Reset
              </Button>
              <Button type="button" size="sm" onClick={exportCsv}>
                Export CSV
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant={preset === item.key ? 'primary' : 'outline'}
                onClick={() => applyPreset(item.key)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label className="mb-1.5">From</Label>
              <DatePicker
                value={dateFrom}
                onChange={(value) => {
                  setPreset('custom');
                  setDateFrom(value);
                }}
              />
            </div>
            <div>
              <Label className="mb-1.5">To</Label>
              <DatePicker
                value={dateTo}
                onChange={(value) => {
                  setPreset('custom');
                  setDateTo(value);
                }}
              />
            </div>
            <div>
              <Label className="mb-1.5">Rider</Label>
              <select
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                value={riderId}
                onChange={(e) => setRiderId(e.target.value)}
              >
                <option value="">All riders</option>
                {(ridersData?.data ?? []).map((rider) => (
                  <option key={rider.id} value={rider.id}>
                    {rider.fullName}
                  </option>
                ))}
              </select>
            </div>
            {section === 'operations' ? (
              <div className="rounded-xl border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-700">
                Operations uses date + rider filters. Status breakdown updates
                automatically.
              </div>
            ) : section === 'revenue' ? (
              <div>
                <Label className="mb-1.5">Search</Label>
                <Input
                  placeholder="Tracking / recipient…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            ) : section === 'commissions' ? (
              <div>
                <Label className="mb-1.5">Commission status</Label>
                <select
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {LOGISTICS_COMMISSION_STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {LOGISTICS_COMMISSION_STATUS_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <Label className="mb-1.5">COD status</Label>
                <select
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All COD statuses</option>
                  {LOGISTICS_COD_STATUSES.filter(
                    (item) => item !== 'not_applicable',
                  ).map((item) => (
                    <option key={item} value={item}>
                      {LOGISTICS_COD_STATUS_LABELS[item]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {(section === 'commissions' || section === 'cod') && (
            <div className="max-w-md">
              <Label className="mb-1.5">Search</Label>
              <Input
                placeholder="Tracking number…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}
        </div>
      </Card>

      {section === 'operations' ? (
        overviewLoading ? (
          <p className="text-sm text-slate-500">Loading operations report…</p>
        ) : overview ? (
          <div className="space-y-5">
            <LogisticsOverviewCharts data={overview} />
            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <h2 className="text-sm font-semibold">
                  Shipment status summary
                </h2>
                <p className="text-xs text-slate-500">
                  {overview.totalShipments} consignments in selected range
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                    <tr>
                      <th className="px-4 py-2.5">#</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(overview.byStatus)
                      .sort((a, b) => b[1] - a[1])
                      .map(([status, count], index) => (
                        <tr
                          key={status}
                          className="border-t border-slate-100 dark:border-slate-800"
                        >
                          <td className="px-4 py-2.5 tabular-nums text-slate-500">
                            {index + 1}
                          </td>
                          <td className="px-4 py-2.5">
                            {getLogisticsStatusLabel(status)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                            {count}
                          </td>
                        </tr>
                      ))}
                    {Object.keys(overview.byStatus).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-slate-500">
                          No shipments in this range.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        ) : null
      ) : null}

      {section === 'revenue' ? (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold">
              Delivered consignments — fee revenue
            </h2>
            <p className="text-xs text-slate-500">
              Filtered fee revenue:{' '}
              {overview ? formatMoney(overview.revenue) : '—'} (delivery{' '}
              {overview ? formatMoney(overview.deliveryFeeRevenue) : '—'} +
              insurance{' '}
              {overview ? formatMoney(overview.insuranceFeeRevenue) : '—'})
            </p>
          </div>
          {revenueLoading ? (
            <p className="px-4 py-8 text-sm text-slate-500">Loading…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Tracking</th>
                    <th className="px-4 py-2.5">Delivery fee</th>
                    <th className="px-4 py-2.5">Insurance</th>
                    <th className="px-4 py-2.5">Total</th>
                    <th className="px-4 py-2.5">Rider</th>
                  </tr>
                </thead>
                <tbody>
                  {(delivered?.data ?? []).map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {(page - 1) * limit + index + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link
                          href={`/dashboard/logistics/shipments/${row.id}`}
                          className="text-brand-600 hover:underline"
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
                      <td className="px-4 py-3 font-medium tabular-nums">
                        {formatMoney(row.deliveryFee + row.insuranceFee)}
                      </td>
                      <td className="px-4 py-3">
                        {row.assignedRider?.fullName ?? '—'}
                      </td>
                    </tr>
                  ))}
                  {(delivered?.data ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-slate-500">
                        No delivered shipments for these filters.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
          <ReportPagination meta={meta} page={page} onPageChange={setPage} />
        </Card>
      ) : null}

      {section === 'commissions' ? (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Rider commissions</h2>
            <p className="text-xs text-slate-500">
              Pending{' '}
              {overview ? formatMoney(overview.commissionPendingAmount) : '—'} ·
              Approved{' '}
              {overview ? formatMoney(overview.commissionApprovedAmount) : '—'}{' '}
              · Paid{' '}
              {overview ? formatMoney(overview.commissionPaidAmount) : '—'}
            </p>
          </div>
          {commissionsLoading ? (
            <p className="px-4 py-8 text-sm text-slate-500">Loading…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Rider</th>
                    <th className="px-4 py-2.5">Tracking</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {(commissions?.data ?? []).map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {(page - 1) * limit + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        {row.rider ? (
                          <Link
                            href={`/dashboard/logistics/riders/${row.rider.id}`}
                            className="text-brand-600 hover:underline"
                          >
                            {row.rider.fullName}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.trackingNumber}
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums">
                        {formatMoney(row.amount)}
                      </td>
                      <td className="px-4 py-3">
                        {LOGISTICS_COMMISSION_STATUS_LABELS[
                          row.status as LogisticsCommissionStatus
                        ] ?? row.status}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {new Date(row.earnedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {(commissions?.data ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-slate-500">
                        No commissions for these filters.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
          <ReportPagination meta={meta} page={page} onPageChange={setPage} />
        </Card>
      ) : null}

      {section === 'cod' ? (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold">COD float report</h2>
            <p className="text-xs text-slate-500">
              Pending{' '}
              {codOverview ? formatMoney(codOverview.pendingAmount) : '—'} ·
              Collected{' '}
              {codOverview ? formatMoney(codOverview.collectedAmount) : '—'} ·
              With riders{' '}
              {codOverview ? formatMoney(codOverview.outstandingHeld) : '—'} ·
              Settled{' '}
              {codOverview ? formatMoney(codOverview.settledAmount) : '—'}
            </p>
          </div>
          {codLoading ? (
            <p className="px-4 py-8 text-sm text-slate-500">Loading…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60">
                  <tr>
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Tracking</th>
                    <th className="px-4 py-2.5">Due</th>
                    <th className="px-4 py-2.5">Collected</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Rider</th>
                  </tr>
                </thead>
                <tbody>
                  {(codShipments?.data ?? []).map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="px-4 py-3 tabular-nums text-slate-500">
                        {(page - 1) * limit + index + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.trackingNumber}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.codAmount)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(row.codCollectedAmount)}
                      </td>
                      <td className="px-4 py-3">
                        {LOGISTICS_COD_STATUS_LABELS[
                          row.codStatus as LogisticsCodStatus
                        ] ?? row.codStatus}
                      </td>
                      <td className="px-4 py-3">
                        {row.assignedRider?.fullName ?? '—'}
                      </td>
                    </tr>
                  ))}
                  {(codShipments?.data ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-slate-500">
                        No COD consignments for these filters.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
          <ReportPagination meta={meta} page={page} onPageChange={setPage} />
        </Card>
      ) : null}
    </LogisticsShell>
  );
}

function ReportPagination({
  meta,
  page,
  onPageChange,
}: {
  meta?: { total: number; page: number; limit: number; totalPages: number };
  page: number;
  onPageChange: (page: number) => void;
}) {
  if (!meta || meta.totalPages <= 1) {
    return meta ? (
      <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
        {meta.total} result{meta.total === 1 ? '' : 's'}
      </div>
    ) : null;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
      <p className="text-xs text-slate-500">
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={page >= meta.totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
