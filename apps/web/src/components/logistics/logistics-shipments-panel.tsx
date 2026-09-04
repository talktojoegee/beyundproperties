'use client';

import {
  getLogisticsStatusLabel,
  LOGISTICS_SHIPMENT_STATUSES,
} from '@saas/constants';
import { useLogisticsShipments } from '@saas/hooks';
import { Button, Card, CardBody, Input, cn } from '@saas/ui';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { LogisticsShell } from './logistics-shell';

type PeriodKey =
  | 'all'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month';

function startOfDay(d: Date) {
  const next = new Date(d);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(d: Date) {
  const next = new Date(d);
  next.setHours(23, 59, 59, 999);
  return next;
}

function startOfWeek(d: Date) {
  const next = startOfDay(d);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  next.setDate(next.getDate() + diff);
  return next;
}

function buildPeriods(now = new Date()) {
  const thisWeekStart = startOfWeek(now);
  const thisWeekEnd = endOfDay(now);
  const lastWeekEnd = endOfDay(
    new Date(thisWeekStart.getTime() - 24 * 60 * 60 * 1000),
  );
  const lastWeekStart = startOfWeek(lastWeekEnd);
  const thisMonthStart = startOfDay(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const lastMonthStart = startOfDay(
    new Date(now.getFullYear(), now.getMonth() - 1, 1),
  );
  const lastMonthEnd = endOfDay(new Date(now.getFullYear(), now.getMonth(), 0));

  return {
    this_week: {
      label: 'This week',
      dateFrom: thisWeekStart.toISOString(),
      dateTo: thisWeekEnd.toISOString(),
    },
    last_week: {
      label: 'Last week',
      dateFrom: lastWeekStart.toISOString(),
      dateTo: lastWeekEnd.toISOString(),
    },
    this_month: {
      label: 'This month',
      dateFrom: thisMonthStart.toISOString(),
      dateTo: thisWeekEnd.toISOString(),
    },
    last_month: {
      label: 'Last month',
      dateFrom: lastMonthStart.toISOString(),
      dateTo: lastMonthEnd.toISOString(),
    },
  } as const;
}

export function LogisticsShipmentsPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const status = searchParams.get('status') ?? undefined;
  const period = (searchParams.get('period') as PeriodKey | null) ?? 'all';
  const page = Number(searchParams.get('page') ?? '1') || 1;
  const periods = useMemo(() => buildPeriods(), []);
  const activePeriod =
    period !== 'all' && period in periods
      ? periods[period as Exclude<PeriodKey, 'all'>]
      : null;

  const listParams = {
    page,
    limit: 20,
    search: search || undefined,
    status,
    dateFrom: activePeriod?.dateFrom,
    dateTo: activePeriod?.dateTo,
  };

  const { data, isLoading } = useLogisticsShipments(listParams);
  const countBase = {
    page: 1,
    limit: 1,
    search: search || undefined,
    status,
  };
  const thisWeek = useLogisticsShipments({
    ...countBase,
    dateFrom: periods.this_week.dateFrom,
    dateTo: periods.this_week.dateTo,
  });
  const lastWeek = useLogisticsShipments({
    ...countBase,
    dateFrom: periods.last_week.dateFrom,
    dateTo: periods.last_week.dateTo,
  });
  const thisMonth = useLogisticsShipments({
    ...countBase,
    dateFrom: periods.this_month.dateFrom,
    dateTo: periods.this_month.dateTo,
  });
  const lastMonth = useLogisticsShipments({
    ...countBase,
    dateFrom: periods.last_month.dateFrom,
    dateTo: periods.last_month.dateTo,
  });
  const allCount = useLogisticsShipments(countBase);

  function updateQuery(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    const query = params.toString();
    router.replace(
      query
        ? `/dashboard/logistics/shipments?${query}`
        : '/dashboard/logistics/shipments',
    );
  }

  const counters: Array<{
    key: PeriodKey;
    label: string;
    count: number | undefined;
  }> = [
    { key: 'all', label: 'All time', count: allCount.data?.meta.total },
    {
      key: 'this_week',
      label: 'This week',
      count: thisWeek.data?.meta.total,
    },
    {
      key: 'last_week',
      label: 'Last week',
      count: lastWeek.data?.meta.total,
    },
    {
      key: 'this_month',
      label: 'This month',
      count: thisMonth.data?.meta.total,
    },
    {
      key: 'last_month',
      label: 'Last month',
      count: lastMonth.data?.meta.total,
    },
  ];

  return (
    <LogisticsShell
      title="Shipments"
      description="Search, filter by status and period, and manage parcel shipments."
      action={
        <Button
          type="button"
          onClick={() => router.push('/dashboard/logistics/shipments/new')}
        >
          New shipment
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {counters.map((item) => {
          const active = period === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() =>
                updateQuery({
                  period: item.key === 'all' ? null : item.key,
                  page: '1',
                })
              }
              className={cn(
                'rounded-2xl border px-3 py-3 text-left transition',
                active
                  ? 'border-brand-600 bg-brand-50 shadow-sm dark:border-brand-500 dark:bg-brand-950/40'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700',
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {item.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {item.count ?? '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {status ? getLogisticsStatusLabel(status) : 'All statuses'}
              </p>
            </button>
          );
        })}
      </div>

      <Card className="mt-4">
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tracking #, phone, name…"
              className="lg:max-w-sm"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => updateQuery({ search: search || null, page: '1' })}
            >
              Search
            </Button>
            <select
              value={status ?? ''}
              onChange={(event) =>
                updateQuery({
                  status: event.target.value || null,
                  page: '1',
                })
              }
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">All statuses</option>
              {LOGISTICS_SHIPMENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {getLogisticsStatusLabel(item)}
                </option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <p className="text-sm text-slate-500">Loading shipments…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2 font-semibold">#</th>
                    <th className="px-3 py-2 font-semibold">Tracking</th>
                    <th className="px-3 py-2 font-semibold">Recipient</th>
                    <th className="px-3 py-2 font-semibold">Rider</th>
                    <th className="px-3 py-2 font-semibold">Route</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                    <th className="px-3 py-2 font-semibold">COD</th>
                    <th className="px-3 py-2 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.data ?? []).map((shipment, index) => (
                    <tr
                      key={shipment.id}
                      className="border-b border-slate-100 dark:border-slate-800/80"
                    >
                      <td className="px-3 py-3 tabular-nums text-slate-500">
                        {(page - 1) * 20 + index + 1}
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          href={`/dashboard/logistics/shipments/${shipment.id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          {shipment.trackingNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {shipment.recipient.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {shipment.recipient.phone}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {shipment.assignedRider?.fullName ?? '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {[shipment.sender.city, shipment.sender.state]
                          .filter(Boolean)
                          .join(', ') || '—'}
                        {' → '}
                        {[shipment.recipient.city, shipment.recipient.state]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {getLogisticsStatusLabel(shipment.status)}
                        </span>
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {shipment.codAmount > 0
                          ? `₦${shipment.codAmount.toLocaleString()}`
                          : '—'}
                      </td>
                      <td className="px-3 py-3 text-slate-500">
                        {new Date(shipment.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {(data?.data ?? []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-3 py-8 text-center text-slate-500"
                      >
                        No shipments found for this filter.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}

          {data?.meta ? (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">
                Page {data.meta.page} of {data.meta.totalPages} ·{' '}
                {data.meta.total} total
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => updateQuery({ page: String(page - 1) })}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= data.meta.totalPages}
                  onClick={() => updateQuery({ page: String(page + 1) })}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>
    </LogisticsShell>
  );
}
