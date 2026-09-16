'use client';

import {
  downloadTenantReportExport,
  useReportsAnalytics,
  useReportsDetail,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import type { ReportsAnalyticsDto, ReportsDetailDto } from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  DatePicker,
  Input,
  Label,
  SearchableSelect,
} from '@saas/ui';
import {
  ArrowUpRight,
  Download,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type DatePreset = '7d' | '30d' | '90d' | 'month' | 'custom';
type ViewMode = 'overview' | 'detail';

const PRESETS: Array<{ key: DatePreset; label: string }> = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: 'month', label: 'This month' },
  { key: 'custom', label: 'Custom' },
];

function toYmd(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function rangeForPreset(preset: Exclude<DatePreset, 'custom'>) {
  const now = new Date();
  const to = toYmd(now);
  if (preset === 'month') {
    return {
      from: toYmd(new Date(now.getFullYear(), now.getMonth(), 1)),
      to,
    };
  }
  const days = preset === '7d' ? 6 : preset === '90d' ? 89 : 29;
  const from = new Date(now);
  from.setDate(from.getDate() - days);
  return { from: toYmd(from), to };
}

function formatMetric(value: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1,
  }).format(value);
}

function formatCell(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
}

function titleCaseStatus(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function ReportsHub() {
  const initial = rangeForPreset('30d');
  const [viewMode, setViewMode] = useState<ViewMode>('overview');
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [dateFrom, setDateFrom] = useState(initial.from);
  const [dateTo, setDateTo] = useState(initial.to);
  const [selectedModules, setSelectedModules] = useState<string[] | null>(null);
  const [detailModule, setDetailModule] = useState('');
  const [detailStatus, setDetailStatus] = useState('');
  const [detailSearch, setDetailSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [detailPage, setDetailPage] = useState(1);
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);
  const [isPending, startTransition] = useTransition();

  const analyticsQuery = useReportsAnalytics(
    {
      dateFrom,
      dateTo,
      modules: selectedModules ?? undefined,
    },
    viewMode === 'overview',
  );

  // Module catalog for drill-down dropdown (independent of overview chip filters)
  const catalogQuery = useReportsAnalytics(
    { dateFrom, dateTo },
    viewMode === 'detail',
  );
  const catalogModules = catalogQuery.data?.availableModules ?? [];

  useEffect(() => {
    if (viewMode !== 'detail') return;
    if (detailModule) return;
    const first = catalogModules[0]?.slug;
    if (first) setDetailModule(first);
  }, [viewMode, detailModule, catalogModules]);

  const detailQuery = useReportsDetail(
    {
      module: detailModule,
      dateFrom,
      dateTo,
      status: detailStatus || undefined,
      search: detailSearch || undefined,
      page: detailPage,
      pageSize: 50,
    },
    viewMode === 'detail' && Boolean(detailModule),
  );

  const data = analyticsQuery.data;
  const detail = detailQuery.data;

  const chartData = useMemo(() => {
    if (!data) return [];
    return data.activityByDay.map((day) => ({
      date: day.date.slice(5),
      fullDate: day.date,
      total: day.total,
    }));
  }, [data]);

  const moduleChartData = useMemo(() => {
    if (!data) return [];
    return data.moduleTotals.map((module) => ({
      name: module.title,
      activity: module.activity,
    }));
  }, [data]);

  function applyPreset(next: DatePreset) {
    setPreset(next);
    if (next === 'custom') return;
    const range = rangeForPreset(next);
    startTransition(() => {
      setDateFrom(range.from);
      setDateTo(range.to);
      setDetailPage(1);
    });
  }

  function toggleModule(slug: string) {
    const available = data?.availableModules.map((item) => item.slug) ?? [];
    const current = selectedModules ?? available;
    const next = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current, slug];
    setSelectedModules(next.length === available.length ? null : next);
  }

  function applySearch() {
    setDetailSearch(searchInput.trim());
    setDetailPage(1);
  }

  async function handleExport(format: 'pdf' | 'xlsx') {
    setExporting(format);
    try {
      if (viewMode === 'detail') {
        if (!detailModule) return;
        await downloadTenantReportExport({
          format,
          mode: 'detail',
          dateFrom,
          dateTo,
          module: detailModule,
          status: detailStatus || undefined,
          search: detailSearch || undefined,
        });
      } else {
        await downloadTenantReportExport({
          format,
          mode: 'overview',
          dateFrom,
          dateTo,
          modules: selectedModules ?? undefined,
        });
      }
    } finally {
      setExporting(null);
    }
  }

  const exportDisabled =
    Boolean(exporting) ||
    (viewMode === 'overview'
      ? analyticsQuery.isLoading
      : !detailModule || detailQuery.isLoading);

  const totalPages = detail
    ? Math.max(1, Math.ceil(detail.total / detail.pageSize))
    : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Stakeholder-ready analytics across your active addons — compare modules, drill into addon ledgers, and export board packs."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={exportDisabled}
              onClick={() => void handleExport('pdf')}
            >
              {exporting === 'pdf' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={exportDisabled}
              onClick={() => void handleExport('xlsx')}
            >
              {exporting === 'xlsx' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="mr-2 h-4 w-4" />
              )}
              Excel
            </Button>
          </div>
        }
      />

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'overview', label: 'Overview' },
                { key: 'detail', label: 'Feature Based-report' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setViewMode(item.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  viewMode === item.key
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => applyPreset(item.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  preset === item.key
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="reports-from">From</Label>
              <DatePicker
                id="reports-from"
                value={dateFrom}
                max={dateTo}
                onChange={(value) => {
                  setPreset('custom');
                  setDateFrom(value);
                  setDetailPage(1);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reports-to">To</Label>
              <DatePicker
                id="reports-to"
                value={dateTo}
                min={dateFrom}
                onChange={(value) => {
                  setPreset('custom');
                  setDateTo(value);
                  setDetailPage(1);
                }}
              />
            </div>

            {viewMode === 'overview' ? (
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Modules
                </p>
                <div className="flex flex-wrap gap-2">
                  {(data?.availableModules ?? []).map((module) => {
                    const active = (
                      selectedModules ??
                      data?.availableModules.map((item) => item.slug) ??
                      []
                    ).includes(module.slug);
                    return (
                      <button
                        key={module.slug}
                        type="button"
                        onClick={() => toggleModule(module.slug)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-200'
                            : 'border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-slate-900 dark:text-slate-400'
                        }`}
                      >
                        {module.title}
                      </button>
                    );
                  })}
                  {!data?.availableModules.length &&
                  !analyticsQuery.isLoading ? (
                    <span className="text-sm text-slate-500">
                      Activate addons to unlock module filters.
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="reports-module">Addon</Label>
                  <SearchableSelect
                    id="reports-module"
                    value={detailModule}
                    placeholder="Select addon"
                    searchPlaceholder="Search addons…"
                    emptyMessage="No active addons"
                    options={catalogModules.map((module) => ({
                      value: module.slug,
                      label: module.title,
                    }))}
                    onChange={(value) => {
                      setDetailModule(value);
                      setDetailStatus('');
                      setDetailSearch('');
                      setSearchInput('');
                      setDetailPage(1);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reports-status">Status / type</Label>
                  <SearchableSelect
                    id="reports-status"
                    value={detailStatus}
                    placeholder="All"
                    searchPlaceholder="Search status…"
                    emptyMessage="No status filters"
                    disabled={!detail?.statusOptions.length}
                    options={[
                      { value: '', label: 'All' },
                      ...(detail?.statusOptions ?? []).map((option) => ({
                        value: option,
                        label: titleCaseStatus(option),
                      })),
                    ]}
                    onChange={(value) => {
                      setDetailStatus(value);
                      setDetailPage(1);
                    }}
                  />
                </div>
              </>
            )}
          </div>

          {viewMode === 'detail' ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Label htmlFor="reports-search">Search records</Label>
                <Input
                  id="reports-search"
                  value={searchInput}
                  placeholder="Name, reference, message…"
                  onChange={(event) => setSearchInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applySearch();
                  }}
                />
              </div>
              <Button type="button" variant="outline" onClick={applySearch}>
                Search
              </Button>
            </div>
          ) : null}
        </CardBody>
      </Card>

      {viewMode === 'overview' ? (
        <OverviewBody
          analyticsQuery={analyticsQuery}
          isPending={isPending}
          data={data}
          chartData={chartData}
          moduleChartData={moduleChartData}
        />
      ) : (
        <DetailBody
          detailQuery={detailQuery}
          detail={detail}
          totalPages={totalPages}
          onPageChange={setDetailPage}
        />
      )}
    </div>
  );
}

function OverviewBody({
  analyticsQuery,
  isPending,
  data,
  chartData,
  moduleChartData,
}: {
  analyticsQuery: ReturnType<typeof useReportsAnalytics>;
  isPending: boolean;
  data: ReportsAnalyticsDto | undefined;
  chartData: Array<{ date: string; fullDate: string; total: number }>;
  moduleChartData: Array<{ name: string; activity: number }>;
}) {
  return (
    <>
      {analyticsQuery.isLoading || isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : null}

      {analyticsQuery.isError ? (
        <Card>
          <CardBody>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Could not load analytics for this range. Adjust filters and try
              again.
            </p>
          </CardBody>
        </Card>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {data.kpis.map((kpi) => (
              <div
                key={kpi.key}
                className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-950/60"
              >
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  {kpi.label}
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatMetric(kpi.value)}
                </p>
                {kpi.hint ? (
                  <p className="mt-1 text-xs text-slate-500">{kpi.hint}</p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-5">
            <Card className="xl:col-span-3">
              <CardBody>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      Activity over time
                    </h3>
                    <p className="text-xs text-slate-500">{data.windowLabel}</p>
                  </div>
                  <Download className="h-4 w-4 text-slate-400" />
                </div>
                {chartData.every((point) => point.total === 0) ? (
                  <ChartEmpty message="No activity in this period" />
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient
                          id="reportsActivity"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#2563eb"
                            stopOpacity={0.35}
                          />
                          <stop
                            offset="100%"
                            stopColor="#2563eb"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullDate ?? ''
                        }
                        formatter={(value: number) => [
                          formatMetric(value),
                          'Events',
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="total"
                        stroke="#2563eb"
                        fill="url(#reportsActivity)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardBody>
            </Card>

            <Card className="xl:col-span-2">
              <CardBody>
                <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Activity by module
                </h3>
                <p className="mb-4 text-xs text-slate-500">
                  Where work concentrated in the selected window
                </p>
                {moduleChartData.every((item) => item.activity === 0) ? (
                  <ChartEmpty message="No module activity yet" />
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart
                      data={moduleChartData}
                      layout="vertical"
                      margin={{ left: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={88}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value: number) => [
                          formatMetric(value),
                          'Events',
                        ]}
                      />
                      <Bar
                        dataKey="activity"
                        fill="#0ea5e9"
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardBody>
            </Card>
          </div>

          {data.insights.length > 0 ? (
            <Card>
              <CardBody>
                <div className="mb-3 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Insights for stakeholders
                  </h3>
                </div>
                <ul className="space-y-2">
                  {data.insights.map((insight) => (
                    <li
                      key={insight}
                      className="text-sm text-slate-600 dark:text-slate-300"
                    >
                      {insight}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}

          <ModuleCards data={data} />
          <KpiLedger data={data} />
        </>
      ) : null}
    </>
  );
}

function DetailBody({
  detailQuery,
  detail,
  totalPages,
  onPageChange,
}: {
  detailQuery: ReturnType<typeof useReportsDetail>;
  detail: ReportsDetailDto | undefined;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (detailQuery.isLoading) {
    return (
      <Card>
        <CardBody className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading addon records…
        </CardBody>
      </Card>
    );
  }

  if (detailQuery.isError) {
    return (
      <Card>
        <CardBody>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Could not load this addon report. Confirm the addon is active and
            try again.
          </p>
        </CardBody>
      </Card>
    );
  }

  if (!detail) {
    return (
      <Card>
        <CardBody>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choose an addon from the dropdown to open its detail ledger.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {detail.title} ledger
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {detail.description} · {detail.windowLabel}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm tabular-nums text-slate-500">
              {formatMetric(detail.total)} record
              {detail.total === 1 ? '' : 's'}
            </p>
            <Link
              href={detail.href}
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Open module
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60">
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-white/10">
                <th className="w-14 px-3 py-2.5 font-medium">S/N</th>
                {detail.columns.map((column) => (
                  <th key={column.key} className="px-3 py-2.5 font-medium">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detail.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={detail.columns.length + 1}
                    className="px-3 py-10 text-center text-slate-500"
                  >
                    No records for this addon in the selected period.
                  </td>
                </tr>
              ) : (
                detail.rows.map((row, index) => {
                  const serial =
                    (detail.page - 1) * detail.pageSize + index + 1;
                  return (
                    <tr
                      key={`${detail.module}-${detail.page}-${index}`}
                      className="border-b border-slate-100 text-slate-700 dark:border-white/5 dark:text-slate-200"
                    >
                      <td className="px-3 py-2.5 align-top tabular-nums text-slate-500">
                        {serial}
                      </td>
                      {detail.columns.map((column) => (
                        <td key={column.key} className="px-3 py-2.5 align-top">
                          {formatCell(row[column.key])}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {detail.total > detail.pageSize ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Page {detail.page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={detail.page <= 1}
                onClick={() => onPageChange(detail.page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={detail.page >= totalPages}
                onClick={() => onPageChange(detail.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

function ModuleCards({ data }: { data: ReportsAnalyticsDto }) {
  if (data.moduleTotals.length === 0) {
    return (
      <Card>
        <CardBody className="space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No modules in this view
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Select at least one active module, or install more from the{' '}
            <Link
              href="/dashboard/marketplace"
              className="font-medium text-brand-600 hover:text-brand-700"
            >
              marketplace
            </Link>
            .
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {data.moduleTotals.map((section) => (
        <Link
          key={section.slug}
          href={section.href}
          className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md dark:border-white/10 dark:bg-slate-950/60 dark:hover:border-brand-500/40"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {section.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {formatMetric(section.activity)} events in period
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-brand-600" />
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-3">
            {section.metrics.map((metric) => (
              <div key={metric.key}>
                <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                  {metric.label}
                </dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatMetric(metric.value)}
                </dd>
              </div>
            ))}
          </dl>
        </Link>
      ))}
    </div>
  );
}

function KpiLedger({ data }: { data: ReportsAnalyticsDto }) {
  if (data.detailRows.length === 0) return null;

  return (
    <Card>
      <CardBody className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            KPI ledger
          </h3>
          <p className="text-xs text-slate-500">
            Snapshot values as of report generation — useful for board packs and
            audits.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-white/10">
                <th className="w-14 px-2 py-2 font-medium">S/N</th>
                <th className="px-2 py-2 font-medium">Module</th>
                <th className="px-2 py-2 font-medium">Metric</th>
                <th className="px-2 py-2 font-medium text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {data.detailRows.map((row, index) => (
                <tr
                  key={`${row.module}-${row.metric}`}
                  className="border-b border-slate-100 text-slate-700 dark:border-white/5 dark:text-slate-200"
                >
                  <td className="px-2 py-2 tabular-nums text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-2 py-2">{row.module}</td>
                  <td className="px-2 py-2">{row.metric}</td>
                  <td className="px-2 py-2 text-right tabular-nums font-medium">
                    {formatMetric(row.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-white/10">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}
