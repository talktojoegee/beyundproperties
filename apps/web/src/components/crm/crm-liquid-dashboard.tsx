'use client';

import { useCrmActivities, useCrmStats } from '@saas/hooks';
import type { CrmActivityDto, CrmLeadDto, CrmStatsDto } from '@saas/types';
import { CurrencyDisplay, cn } from '@saas/ui';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Plus,
  Star,
  TrendingUp,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  CRM_SOURCE_CHART_COLORS,
  getActivityTypeLabel,
  getCrmAvgDealValue,
  getLeadSourceLabel,
  pipelineStatsHaveCounts,
} from '../../lib/crm-utils';
import './crm-liquid.css';

const CrmFinleyPipelineChart = dynamic(
  () => import('./crm-dashboard-charts').then((m) => m.CrmFinleyPipelineChart),
  {
    ssr: false,
    loading: () => <div className="crm-finley-shimmer h-[12rem]" />,
  },
);
const CrmDealOutcomeDonutChart = dynamic(
  () =>
    import('./crm-dashboard-charts').then((m) => m.CrmDealOutcomeDonutChart),
  {
    ssr: false,
    loading: () => <div className="crm-finley-shimmer h-[12rem]" />,
  },
);
const CrmLeadSourcePieChart = dynamic(
  () => import('./crm-dashboard-charts').then((m) => m.CrmLeadSourcePieChart),
  {
    ssr: false,
    loading: () => <div className="crm-finley-shimmer h-[12rem]" />,
  },
);

type ChartView = 'pipeline' | 'outcomes' | 'sources';

function leadInitials(lead: CrmLeadDto) {
  const fromName = [lead.firstName, lead.lastName]
    .filter(Boolean)
    .map((p) => p![0]?.toUpperCase())
    .join('');
  if (fromName) return fromName.slice(0, 2);
  if (lead.contactName) {
    const parts = lead.contactName.trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }
  return lead.title.slice(0, 2).toUpperCase();
}

function computePipelineHealth(stats: CrmStatsDto | undefined) {
  if (!stats) {
    return {
      score: 0,
      rows: [] as Array<{ label: string; pct: number; tone: string }>,
    };
  }

  const total = stats.totalLeads || 1;
  const openPct = Math.round((stats.openLeads / total) * 100);
  const winPct = Math.min(100, stats.winRate);
  const newMomentum = Math.min(100, stats.newLeadsThisMonth * 12);
  const contactScore = Math.min(100, Math.round(stats.totalContacts * 4));

  const score = Math.round(
    winPct * 0.35 + openPct * 0.25 + newMomentum * 0.2 + contactScore * 0.2,
  );

  return {
    score: Math.min(100, Math.max(0, score)),
    rows: [
      { label: 'Win rate', pct: winPct, tone: 'brand' },
      { label: 'Open pipeline', pct: openPct, tone: 'sky' },
      { label: 'New leads', pct: newMomentum, tone: 'violet' },
      { label: 'Contacts', pct: contactScore, tone: 'amber' },
    ],
  };
}

function upcomingActivities(activities: CrmActivityDto[] | undefined) {
  const now = Date.now();
  return (activities ?? [])
    .filter((a) => a.dueAt && !a.completedAt)
    .filter((a) => new Date(a.dueAt!).getTime() >= now - 86_400_000)
    .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime())
    .slice(0, 5);
}

function ChartPanel({
  view,
  stats,
  loading,
  pipelineByStage,
  leadsBySource,
  chartsLoading,
}: {
  view: ChartView;
  stats: CrmStatsDto | undefined;
  loading: boolean;
  pipelineByStage: CrmStatsDto['pipelineByStage'];
  leadsBySource: CrmStatsDto['leadsBySource'];
  chartsLoading: boolean;
}) {
  if (chartsLoading && view === 'pipeline') {
    return <div className="crm-finley-shimmer crm-finley-chart-wrap" />;
  }
  if (loading && view === 'outcomes') {
    return <div className="crm-finley-shimmer crm-finley-chart-wrap" />;
  }
  if (chartsLoading && view === 'sources') {
    return <div className="crm-finley-shimmer crm-finley-chart-wrap" />;
  }

  return (
    <div className="crm-finley-chart-wrap">
      {view === 'outcomes' ? (
        <CrmDealOutcomeDonutChart
          openLeads={stats?.openLeads ?? 0}
          wonLeads={stats?.wonLeads ?? 0}
          lostLeads={stats?.lostLeads ?? 0}
        />
      ) : view === 'sources' ? (
        <CrmLeadSourcePieChart sources={leadsBySource} />
      ) : (
        <CrmFinleyPipelineChart stages={pipelineByStage} />
      )}
    </div>
  );
}

function InsightsPanel({
  isLoading,
  stats,
  avgDealValue,
  health,
}: {
  isLoading: boolean;
  stats: CrmStatsDto | undefined;
  avgDealValue: string;
  health: ReturnType<typeof computePipelineHealth>;
}) {
  const cells = [
    {
      label: 'Pipeline',
      value: isLoading ? (
        '—'
      ) : (
        <CurrencyDisplay value={stats?.pipelineValue ?? '0'} />
      ),
    },
    {
      label: 'Open',
      value: isLoading ? '—' : String(stats?.openLeads ?? 0),
    },
    {
      label: 'Won',
      value: isLoading ? '—' : String(stats?.wonLeads ?? 0),
      valueClass: 'text-emerald-600',
    },
    {
      label: 'Avg deal',
      value: isLoading ? '—' : <CurrencyDisplay value={avgDealValue} />,
    },
  ];

  return (
    <div className="crm-finley-card crm-finley-insights p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50">
          Snapshot
        </h2>
        <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
          <Star className="h-3 w-3 fill-current" />
          <span className="text-[11px] font-bold tabular-nums">
            {isLoading ? '—' : `${health.score}/100`}
          </span>
        </div>
      </div>
      <div className="crm-finley-summary-grid mt-3">
        {cells.map((cell) => (
          <div key={cell.label} className="crm-finley-summary-cell">
            <p className="text-[11px] font-medium text-stone-500">
              {cell.label}
            </p>
            <p
              className={cn(
                'mt-0.5 text-sm font-bold tabular-nums text-stone-900 dark:text-stone-50',
                cell.valueClass,
              )}
            >
              {cell.value}
            </p>
          </div>
        ))}
      </div>
      <div className="crm-finley-insights-divider" />
      <PipelineHealthRows health={health} isLoading={isLoading} />
    </div>
  );
}

function PipelineHealthRows({
  health,
  isLoading,
}: {
  health: ReturnType<typeof computePipelineHealth>;
  isLoading: boolean;
}) {
  return (
    <div className="space-y-2.5">
      {health.rows.map((row) => (
        <div key={row.label}>
          <div className="mb-1 flex justify-between gap-2 text-[11px]">
            <span className="font-medium text-stone-600 dark:text-stone-300">
              {row.label}
            </span>
            <span className="shrink-0 tabular-nums text-stone-500">
              {isLoading ? '—' : `${row.pct}%`}
            </span>
          </div>
          <div className="crm-finley-health-bar">
            <div
              className={cn(
                'crm-finley-health-fill',
                `crm-finley-health-fill--${row.tone}`,
              )}
              style={{ width: `${row.pct}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function ChartViewToggle({
  chartView,
  setChartView,
}: {
  chartView: ChartView;
  setChartView: (v: ChartView) => void;
}) {
  const options: { id: ChartView; label: string }[] = [
    { id: 'pipeline', label: 'Stages' },
    { id: 'outcomes', label: 'Outcomes' },
    { id: 'sources', label: 'Sources' },
  ];
  return (
    <div className="crm-finley-toggle w-fit">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          data-active={chartView === opt.id}
          onClick={() => setChartView(opt.id)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function CrmLiquidDashboard() {
  const { data: stats, isLoading } = useCrmStats();
  const { data: activities, isLoading: activitiesLoading } = useCrmActivities({
    page: 1,
    limit: 12,
  });

  const [chartView, setChartView] = useState<ChartView>('pipeline');

  const pipelineByStage = stats?.pipelineByStage ?? [];
  const leadsBySource = stats?.leadsBySource ?? [];
  const recentLeads = stats?.recentLeads ?? [];
  const avgDealValue = getCrmAvgDealValue(stats);
  const health = useMemo(() => computePipelineHealth(stats), [stats]);
  const upcoming = useMemo(
    () => upcomingActivities(activities?.data),
    [activities?.data],
  );

  const sourceTotal = leadsBySource.reduce((s, x) => s + x.count, 0);
  const topSources = leadsBySource.filter((s) => s.count > 0).slice(0, 4);

  const chartsLoading = isLoading && !pipelineStatsHaveCounts(pipelineByStage);

  return (
    <div className="crm-finley -mt-1 space-y-3 pb-20 sm:pb-2">
      <Link
        href="/dashboard/crm/leads/new"
        className="crm-finley-fab"
        aria-label="Add lead"
      >
        <Plus className="h-5 w-5" />
      </Link>

      <div className="crm-finley-stats-row">
        <div className="crm-finley-stat crm-finley-stat--wide">
          <p className="text-sm font-medium text-stone-500">Pipeline value</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
            <p className="crm-finley-stat-value min-w-0">
              {isLoading ? (
                '—'
              ) : (
                <CurrencyDisplay value={stats?.pipelineValue ?? '0'} />
              )}
            </p>
            {!isLoading ? (
              <span className="crm-finley-badge-up">
                <ArrowUpRight className="h-3 w-3" />
                {stats?.winRate ?? 0}% win
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            {isLoading ? '—' : `${stats?.openLeads ?? 0} open opportunities`}
          </p>
        </div>

        <div className="crm-finley-stat">
          <p className="text-sm font-medium text-stone-500">Open leads</p>
          <p className="crm-finley-stat-value mt-2">
            {isLoading ? '—' : (stats?.openLeads ?? 0)}
          </p>
          <p className="mt-2 text-xs text-stone-500">Active in your pipeline</p>
        </div>

        <div className="crm-finley-stat">
          <p className="text-sm font-medium text-stone-500">New this month</p>
          <div className="mt-2 flex items-end justify-between gap-2">
            <p className="crm-finley-stat-value">
              {isLoading ? '—' : (stats?.newLeadsThisMonth ?? 0)}
            </p>
            {!isLoading && (stats?.newLeadsThisMonth ?? 0) > 0 ? (
              <span className="crm-finley-badge-up">
                <TrendingUp className="h-3 w-3" />
                Fresh
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            Leads created this month
          </p>
        </div>

        <div className="crm-finley-stat">
          <p className="text-sm font-medium text-stone-500">Contacts</p>
          <p className="crm-finley-stat-value mt-2">
            {isLoading ? '—' : (stats?.totalContacts ?? 0)}
          </p>
          <p className="mt-2 text-xs text-stone-500">
            {isLoading
              ? '—'
              : `${stats?.wonLeads ?? 0} won · ${stats?.lostLeads ?? 0} lost`}
          </p>
        </div>
        <Link
          href="/dashboard/crm/leads/new"
          className="crm-finley-btn-primary crm-finley-stats-action hidden sm:inline-flex"
        >
          <Plus className="h-4 w-4" />
          Add lead
        </Link>
      </div>

      <div className="crm-finley-analytics">
        <div className="crm-finley-card min-w-0 p-3 sm:p-4">
          <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50">
              Pipeline flow
            </h2>
            <ChartViewToggle
              chartView={chartView}
              setChartView={setChartView}
            />
          </div>
          <ChartPanel
            view={chartView}
            stats={stats}
            loading={isLoading}
            pipelineByStage={pipelineByStage}
            leadsBySource={leadsBySource}
            chartsLoading={chartsLoading}
          />
        </div>

        <InsightsPanel
          isLoading={isLoading}
          stats={stats}
          avgDealValue={avgDealValue}
          health={health}
        />
      </div>

      <div className="crm-finley-bottom">
        <div className="crm-finley-card crm-finley-panel p-4 sm:p-5">
          <div className="crm-finley-panel-head">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">
                Recent leads
              </h2>
              <p className="text-xs text-stone-500">Latest pipeline movement</p>
            </div>
            <Link
              href="/dashboard/crm/leads"
              className="shrink-0 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View all
            </Link>
          </div>
          <div className="crm-finley-panel-body">
            {isLoading ? (
              <p className="crm-finley-panel-empty">Loading leads…</p>
            ) : recentLeads.length === 0 ? (
              <p className="crm-finley-panel-empty">No leads yet</p>
            ) : (
              recentLeads.slice(0, 5).map((lead) => (
                <div key={lead.id} className="crm-finley-lead-row">
                  <div className="crm-finley-avatar">{leadInitials(lead)}</div>
                  <Link
                    href={`/dashboard/crm/leads/${lead.id}`}
                    className="crm-finley-lead-title text-stone-900 hover:text-brand-600 dark:text-stone-100"
                  >
                    {lead.title}
                  </Link>
                  <p className="crm-finley-lead-amount">
                    {lead.value ? (
                      <CurrencyDisplay value={lead.value} />
                    ) : (
                      <span className="text-stone-400">—</span>
                    )}
                  </p>
                  <p className="crm-finley-lead-meta">
                    {lead.pipelineStageLabel} ·{' '}
                    {getLeadSourceLabel(lead.source)} ·{' '}
                    {new Date(lead.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="crm-finley-card crm-finley-panel p-4 sm:p-5">
          <div className="crm-finley-panel-head">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">
                Upcoming
              </h2>
              <p className="text-xs text-stone-500">Follow-ups & tasks</p>
            </div>
            <Link
              href="/dashboard/crm/activities"
              className="shrink-0 text-xs font-semibold text-brand-600"
            >
              View all
            </Link>
          </div>
          <div className="crm-finley-panel-body">
            {activitiesLoading ? (
              <p className="crm-finley-panel-empty">Loading…</p>
            ) : upcoming.length === 0 ? (
              <p className="crm-finley-panel-empty">No upcoming tasks</p>
            ) : (
              upcoming.map((activity) => (
                <div key={activity.id} className="crm-finley-task-row">
                  <div className="crm-finley-task-icon">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {activity.subject}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {getActivityTypeLabel(activity.type)}
                      {activity.leadTitle ? ` · ${activity.leadTitle}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-stone-500">
                    {activity.dueAt
                      ? new Date(activity.dueAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="crm-finley-card crm-finley-panel p-4 sm:p-5">
          <div className="crm-finley-panel-head">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-50">
                Lead sources
              </h2>
              <p className="text-xs text-stone-500">Where deals originate</p>
            </div>
          </div>
          <div className="crm-finley-panel-body">
            {chartsLoading || sourceTotal === 0 ? (
              <p className="crm-finley-panel-empty">No source data yet</p>
            ) : (
              <>
                <div className="crm-finley-source-track">
                  {topSources.map((item, index) => (
                    <div
                      key={item.source}
                      className="crm-finley-source-seg"
                      style={{
                        width: `${(item.count / sourceTotal) * 100}%`,
                        background:
                          CRM_SOURCE_CHART_COLORS[
                            index % CRM_SOURCE_CHART_COLORS.length
                          ],
                      }}
                      title={getLeadSourceLabel(item.source)}
                    />
                  ))}
                </div>
                <div
                  className={cn(
                    'crm-finley-source-mini-grid mt-4',
                    topSources.length === 1 &&
                      'crm-finley-source-mini-grid--single',
                  )}
                >
                  {topSources.map((item, index) => {
                    const pct = Math.round((item.count / sourceTotal) * 100);
                    return (
                      <div key={item.source} className="crm-finley-mini">
                        <p className="truncate text-xs font-medium text-stone-500">
                          {getLeadSourceLabel(item.source)}
                        </p>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                          {pct}%
                        </p>
                        <p className="text-xs text-stone-400">
                          {item.count} lead{item.count === 1 ? '' : 's'}
                        </p>
                        <span
                          className="mt-2 inline-block h-1 w-8 rounded-full"
                          style={{
                            background:
                              CRM_SOURCE_CHART_COLORS[
                                index % CRM_SOURCE_CHART_COLORS.length
                              ],
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                {(stats?.lostLeads ?? 0) > 0 ? (
                  <p className="mt-4 flex items-center gap-1 text-xs text-stone-500">
                    <ArrowDownRight className="h-3 w-3 shrink-0 text-rose-500" />
                    {stats?.lostLeads} closed lost this period
                  </p>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
