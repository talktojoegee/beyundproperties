'use client';

import { AGENTS_NAV_OPERATIONS } from '@saas/constants';
import {
  useAgentsCommissionAnalytics,
  useAgentsOverview,
  useCrmStats,
  useHasCrmAddon,
  useUpdateCrmActivity,
} from '@saas/hooks';
import type {
  CrmLeadDto,
  PropertyAgentCommissionAnalyticsDto,
  PropertyAgentCommissionDto,
  PropertyAgentCommissionSummaryDto,
  PropertyAgentFollowUpItemDto,
  PropertyAgentOverviewDto,
  PropertyAgentPayoutDto,
} from '@saas/types';
import { Button, cn, EmptyRow, Switch, Table, Td, Th } from '@saas/ui';
import {
  AgentsCommissionBarChart,
  AgentsPaidSparkline,
} from './agents-brickline-charts';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  Mail,
  Phone,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { formatAgentMoney } from './agents-shared';
import './agents-brickline.css';

const DEAL_STAGE_LABELS = [
  'Offer',
  'Inspection',
  'Appraisal',
  'Financing',
  'Close',
];

function dayHeading() {
  return new Date().toLocaleDateString(undefined, { weekday: 'long' });
}

function formatSubtitle(overview: PropertyAgentOverviewDto | undefined) {
  const showings = overview?.scheduleToday.length ?? 0;
  const closings =
    overview?.dealsInProgress.filter((d) => d.stagesCompleted >= 4).length ?? 0;
  const assignments = overview?.activeAssignments ?? 0;
  if (showings > 0 || closings > 0) {
    return `${showings} on calendar today · ${closings} deals near close`;
  }
  return `${assignments} active assignments in motion`;
}

function scheduleDotClass(tone: string) {
  switch (tone) {
    case 'showing':
      return 'bg-emerald-500';
    case 'photos':
      return 'bg-sky-400';
    case 'inspection':
      return 'bg-violet-400';
    case 'call':
      return 'bg-amber-400';
    default:
      return 'bg-slate-400';
  }
}

function CommissionHeroCard({
  overview,
  loading,
  paidTrend,
  trendLoading,
}: {
  overview?: PropertyAgentOverviewDto;
  loading: boolean;
  paidTrend: Array<{ name: string; amount: number }>;
  trendLoading: boolean;
}) {
  const ytd = Number(overview?.paidYtd.total ?? 0);
  const goal = Number(overview?.commissionGoal ?? 1);
  const pct = goal > 0 ? Math.min(100, Math.round((ytd / goal) * 100)) : 0;

  return (
    <div className="agents-brickline-primary flex h-full flex-col p-6 sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-widest text-white/75">
        Paid commission YTD
      </p>
      <p className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        {loading ? '—' : formatAgentMoney(overview?.paidYtd.total ?? '0')}
      </p>
      <p className="mt-2 text-sm text-white/85">
        {loading
          ? 'Loading trend…'
          : `${pct}% of ${formatAgentMoney(overview?.commissionGoal ?? '0')} goal`}
      </p>
      <SparklineChart data={paidTrend} loading={loading || trendLoading} />
      <p className="mt-auto pt-4 text-xs text-white/70">
        This month:{' '}
        {loading ? '—' : formatAgentMoney(overview?.paidThisMonth.total ?? '0')}
      </p>
    </div>
  );
}

function SparklineChart({
  data,
  loading,
}: {
  data: Array<{ name: string; amount: number }>;
  loading: boolean;
}) {
  if (loading) {
    return <div className="mt-6 h-28 animate-pulse rounded-2xl bg-white/10" />;
  }
  if (!data.length) {
    return (
      <div className="mt-6 flex h-28 items-center justify-center rounded-2xl border border-dashed border-white/25 bg-white/5 text-center text-xs text-white/70">
        Paid commissions will chart here
      </div>
    );
  }
  return <AgentsPaidSparkline data={data} />;
}

function PipelineCard({
  overview,
  crmOpenLeads,
  crmStages,
  hasCrm,
  loading,
}: {
  overview?: PropertyAgentOverviewDto;
  crmOpenLeads: number;
  crmStages: Array<{ label: string; count: number; color: string }>;
  hasCrm: boolean;
  loading: boolean;
}) {
  const total = hasCrm ? crmOpenLeads : (overview?.activeAssignments ?? 0);
  const stages = hasCrm
    ? crmStages
    : [
        {
          label: 'Active',
          count: overview?.activeAssignments ?? 0,
          color: '#c00000',
        },
        {
          label: 'Accrued',
          count: overview?.accruedCommissions.count ?? 0,
          color: '#f59e0b',
        },
        {
          label: 'Approved',
          count: overview?.approvedCommissions.count ?? 0,
          color: '#2563eb',
        },
        {
          label: 'Agents',
          count: overview?.activeAgents ?? 0,
          color: '#64748b',
        },
      ];
  const max = Math.max(...stages.map((s) => s.count), 1);

  return (
    <div className="agents-brickline-card h-full p-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
        {hasCrm ? 'Pipeline' : 'Assignments'}
      </p>
      <p className="mt-2 text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
        {loading ? '—' : total}
      </p>
      <p className="text-sm text-stone-500">
        {hasCrm ? 'active leads' : 'active deals'}
      </p>
      <div className="mt-6 space-y-3">
        {stages.slice(0, 5).map((stage) => (
          <PipelineStageRow
            key={stage.label}
            stage={stage}
            max={max}
            loading={loading}
          />
        ))}
      </div>
    </div>
  );
}

function PipelineStageRow({
  stage,
  max,
  loading,
}: {
  stage: { label: string; count: number; color: string };
  max: number;
  loading: boolean;
}) {
  const width = loading ? 0 : Math.round((stage.count / max) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs font-medium text-stone-600 dark:text-stone-300">
        <span>{stage.label}</span>
        <span className="tabular-nums">{loading ? '—' : stage.count}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.max(width, 4)}%`,
            backgroundColor: stage.color,
          }}
        />
      </div>
    </div>
  );
}

export function AgentsBricklineDashboard() {
  const pathname = usePathname();
  const { data: overview, isPending: overviewPending } =
    useAgentsOverview(true);
  const overviewReady = Boolean(overview);
  const overviewLoading = overviewPending && !overviewReady;
  const { data: analytics, isPending: analyticsPending } =
    useAgentsCommissionAnalytics(true, overviewReady);
  const analyticsLoading = analyticsPending && !analytics;
  const { hasCrm } = useHasCrmAddon();
  const { data: crmStats } = useCrmStats(hasCrm);
  const updateActivity = useUpdateCrmActivity();
  const [followUps, setFollowUps] = useState<PropertyAgentFollowUpItemDto[]>(
    [],
  );

  useEffect(() => {
    setFollowUps(overview?.followUps ?? []);
  }, [overview?.followUps]);

  const crmStages = useMemo(
    () =>
      (crmStats?.pipelineByStage ?? []).map((stage) => ({
        label: stage.label,
        count: stage.count,
        color: stage.color || '#c00000',
      })),
    [crmStats?.pipelineByStage],
  );

  const mergedFollowUps = followUps.length
    ? followUps
    : (overview?.followUps ?? []);

  function toggleFollowUp(item: PropertyAgentFollowUpItemDto, done: boolean) {
    if (!done) {
      setFollowUps(
        (overview?.followUps ?? []).map((row) =>
          row.id === item.id ? { ...row, completed: false } : row,
        ),
      );
      return;
    }
    setFollowUps((current) => {
      const base = current.length ? current : (overview?.followUps ?? []);
      return base.map((row) =>
        row.id === item.id ? { ...row, completed: true } : row,
      );
    });
    if (item.kind === 'activity') {
      updateActivity.mutate({
        id: item.id,
        input: { completedAt: new Date().toISOString() },
      });
    }
  }

  const overdueCount = mergedFollowUps.filter(
    (row) => row.overdue && !row.completed,
  ).length;

  const spotlight = overview?.spotlight;
  const paidTrend = useMemo(
    () =>
      (analytics?.monthlyPaidTrend ?? []).map((row) => ({
        name: row.label,
        amount: Number(row.amount),
      })),
    [analytics?.monthlyPaidTrend],
  );

  return (
    <div className="agents-brickline">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav className="agents-brickline-nav" aria-label="Agents sections">
          {AGENTS_NAV_OPERATIONS.map((item) => {
            const href = `/dashboard${item.href}`;
            const active =
              item.href === '/agents'
                ? pathname === '/dashboard/agents' ||
                  pathname === '/dashboard/agents/'
                : pathname.startsWith(href);
            return (
              <Link key={item.id} href={href} data-active={active}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/agents/field/new">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-stone-300 bg-white/80"
            >
              Register agent
            </Button>
          </Link>
          <Link href="/dashboard/agents/assignments">
            <Button size="sm" className="rounded-full">
              <Plus className="h-4 w-4" />
              Assign deal
            </Button>
          </Link>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
            {dayHeading()}.
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            {formatSubtitle(overview)}
          </p>
        </div>
        <Link
          href="/dashboard/agents/field"
          className="flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/80 px-3 py-2 text-sm text-stone-500 shadow-sm dark:border-stone-700 dark:bg-stone-900/60"
        >
          <Search className="h-4 w-4" />
          <span>Search agents & deals</span>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <CommissionHeroCard
            overview={overview}
            loading={overviewLoading}
            paidTrend={paidTrend}
            trendLoading={analyticsLoading}
          />
        </div>
        <div className="lg:col-span-4">
          <PipelineCard
            overview={overview}
            crmOpenLeads={crmStats?.openLeads ?? 0}
            crmStages={crmStages}
            hasCrm={hasCrm}
            loading={overviewLoading}
          />
        </div>
        <div className="agents-brickline-card lg:col-span-4 p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
              Today
            </p>
            <Calendar className="h-4 w-4 text-stone-400" />
          </div>
          {overviewLoading ? (
            <p className="text-sm text-stone-500">Loading schedule…</p>
          ) : overview?.scheduleToday.length ? (
            <ul className="space-y-4">
              {overview.scheduleToday.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <span
                    className={cn(
                      'agents-brickline-schedule-dot mt-1.5',
                      scheduleDotClass(item.tone),
                    )}
                  />
                  <ScheduleTimeBlock
                    className="min-w-0 flex-1"
                    time={item.timeLabel}
                    title={item.title}
                    subtitle={item.subtitle}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">
              No visits or tasks on the calendar for today.
            </p>
          )}
        </div>

        <div className="agents-brickline-card lg:col-span-4 p-6">
          {hasCrm && crmStats?.recentLeads?.[0] ? (
            <HotLeadCard lead={crmStats.recentLeads[0]} />
          ) : (
            <>
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                  Agent spotlight
                </p>
              </div>
              {spotlight ? (
                <>
                  <AgentSpotlightHeader
                    spotlight={spotlight}
                    className="flex gap-4"
                  />
                  <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                    {spotlight.summary}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {spotlight.email ? (
                      <a
                        href={`mailto:${spotlight.email}`}
                        className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:bg-stone-800 dark:text-stone-100"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Message
                      </a>
                    ) : null}
                    {spotlight.phone ? (
                      <a
                        href={`tel:${spotlight.phone}`}
                        className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:bg-stone-800 dark:text-stone-100"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    ) : null}
                    <Link
                      href={`/dashboard/agents/field/${spotlight.agentId}`}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      View profile
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-sm text-stone-500">
                  Register an agent to see your top performer here.
                </p>
              )}
            </>
          )}
        </div>

        <div className="agents-brickline-card lg:col-span-5 p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
                In progress
              </p>
              <p className="text-sm text-stone-500">Active assignments</p>
            </div>
            <Link
              href="/dashboard/agents/assignments"
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View all
            </Link>
          </div>
          {overview?.dealsInProgress.length ? (
            <div className="space-y-4">
              {overview.dealsInProgress.slice(0, 4).map((deal) => (
                <div
                  key={deal.id}
                  className="rounded-2xl bg-stone-50/80 p-3 dark:bg-stone-900/40"
                >
                  <DealRow deal={deal} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-500">
              Assign agents to listings or properties to track deal progress.
            </p>
          )}
        </div>

        <div className="agents-brickline-dark-panel lg:col-span-3 p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-400">
              Follow-ups
            </p>
            {overdueCount > 0 ? (
              <span className="agents-brickline-pill bg-rose-500/20 text-rose-200">
                <Bell className="h-3 w-3" />
                {overdueCount} overdue
              </span>
            ) : null}
          </div>
          <ul className="space-y-3">
            {mergedFollowUps.length === 0 ? (
              <li className="text-sm text-stone-400">
                You&apos;re all caught up.
              </li>
            ) : (
              mergedFollowUps.slice(0, 6).map((item) => (
                <li
                  key={`${item.kind}-${item.id}`}
                  className={cn(
                    'flex items-start gap-3 rounded-xl px-1 py-1 transition',
                    item.completed && 'opacity-50',
                  )}
                >
                  <Switch
                    checked={item.completed}
                    aria-label={`Complete ${item.title}`}
                    onChange={(checked) => toggleFollowUp(item, checked)}
                    className="mt-0.5 shrink-0 scale-90"
                  />
                  <FollowUpText item={item} className="min-w-0 flex-1" />
                </li>
              ))
            )}
          </ul>
          <Link
            href="/dashboard/agents/commissions"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-red-200 hover:text-white"
          >
            Open commissions
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <CommissionsSummarySection
          overview={overview}
          analytics={analytics}
          overviewLoading={overviewLoading}
          analyticsLoading={analyticsLoading}
        />
      </div>
    </div>
  );
}

function AgentSpotlightHeader({
  spotlight,
  className,
}: {
  spotlight: NonNullable<PropertyAgentOverviewDto['spotlight']>;
  className?: string;
}) {
  const initials = spotlight.agentName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className={className}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-lg font-bold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-stone-900 dark:text-stone-50">
          {spotlight.agentName}
        </p>
        <p className="text-xs text-stone-500">
          {spotlight.jobTitle ?? 'Field agent'}
        </p>
        <span className="agents-brickline-pill mt-2 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
          {spotlight.matchPercent}% active score
        </span>
      </div>
    </div>
  );
}

function DealRow({
  deal,
}: {
  deal: PropertyAgentOverviewDto['dealsInProgress'][number];
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-stone-900 dark:text-stone-50">
            {deal.title}
          </p>
          <p className="text-xs text-stone-500">
            {deal.agentName}
            {deal.subtitle ? ` · ${deal.subtitle}` : ''}
          </p>
        </div>
        {deal.amount ? (
          <p className="shrink-0 text-sm font-semibold tabular-nums text-stone-800 dark:text-stone-100">
            {formatAgentMoney(deal.amount)}
          </p>
        ) : null}
      </div>
      <div className="agents-brickline-stage-track mt-3">
        {Array.from({ length: deal.stagesTotal }).map((_, index) => {
          const done = index < deal.stagesCompleted;
          const gap = deal.gapStageIndex === index;
          return (
            <span
              key={index}
              className="agents-brickline-stage-seg"
              data-done={done}
              data-gap={gap}
              title={DEAL_STAGE_LABELS[index]}
            />
          );
        })}
      </div>
      <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-stone-400">
        {
          DEAL_STAGE_LABELS[
            Math.min(deal.stagesCompleted, DEAL_STAGE_LABELS.length - 1)
          ]
        }
      </p>
    </>
  );
}

function FollowUpText({
  item,
  className,
}: {
  item: PropertyAgentFollowUpItemDto;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-sm font-medium text-stone-100">{item.title}</p>
      {item.subtitle ? (
        <p className="text-xs text-stone-400">{item.subtitle}</p>
      ) : null}
    </div>
  );
}

function CommissionsSummarySection({
  overview,
  analytics,
  overviewLoading,
  analyticsLoading,
}: {
  overview?: PropertyAgentOverviewDto;
  analytics?: PropertyAgentCommissionAnalyticsDto;
  overviewLoading: boolean;
  analyticsLoading: boolean;
}) {
  const agentRows: PropertyAgentCommissionSummaryDto[] =
    analytics?.commissionSummaryByAgent ?? [];

  const chartData = useMemo(() => {
    const paid = analytics?.monthlyPaidTrend ?? [];
    const earned = analytics?.monthlyEarnedTrend ?? [];
    return paid.map((month, index) => ({
      name: month.label,
      earned: Number(earned[index]?.amount ?? 0),
      paid: Number(month.amount),
    }));
  }, [analytics?.monthlyEarnedTrend, analytics?.monthlyPaidTrend]);

  const totals = useMemo(() => {
    return agentRows.reduce(
      (acc, row) => ({
        earned: acc.earned + Number(row.earned),
        paid: acc.paid + Number(row.paid),
        pending: acc.pending + Number(row.pending),
        payoutsPaid: acc.payoutsPaid + Number(row.payoutsPaid),
      }),
      { earned: 0, paid: 0, pending: 0, payoutsPaid: 0 },
    );
  }, [agentRows]);

  const loading = overviewLoading || analyticsLoading;

  return (
    <div className="agents-brickline-card lg:col-span-12 overflow-hidden p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            Commissions & payouts
          </p>
          <h2 className="mt-1 text-xl font-semibold text-stone-900 dark:text-stone-50">
            Agent earnings summary
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/agents/commissions">
            <Button size="sm" variant="outline" className="rounded-full">
              Commissions
            </Button>
          </Link>
          <Link href="/dashboard/agents/payouts">
            <Button size="sm" className="rounded-full">
              Payouts
            </Button>
          </Link>
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryStat
          label="Earned (all)"
          value={formatAgentMoney(String(totals.earned))}
          loading={loading}
        />
        <SummaryStat
          label="Paid to agents"
          value={formatAgentMoney(
            overview?.paidYtd.total ?? String(totals.paid),
          )}
          hint={`${overview?.paidThisMonth.count ?? 0} this month`}
          loading={loading}
        />
        <SummaryStat
          label="Pending approval"
          value={formatAgentMoney(
            overview?.accruedCommissions.total ?? String(totals.pending),
          )}
          hint={`${overview?.accruedCommissions.count ?? 0} accrued`}
          loading={loading}
        />
        <SummaryStat
          label="Payout runs (paid)"
          value={formatAgentMoney(String(totals.payoutsPaid))}
          hint={`${overview?.approvedCommissions.count ?? 0} approved`}
          loading={loading}
        />
      </div>

      <RecentCommissionsAndPayoutsTable
        commissions={overview?.recentCommissions ?? []}
        payouts={overview?.recentPayouts ?? []}
        loading={overviewLoading}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-2xl border border-stone-200/80 dark:border-white/10">
          <Table>
            <thead>
              <tr className="border-b border-brand-600/10 bg-brand-600/[0.06] dark:bg-brand-600/10">
                <Th>Agent</Th>
                <Th className="text-right">Earned</Th>
                <Th className="text-right">Paid</Th>
                <Th className="text-right">Pending</Th>
                <Th className="text-right">Payouts</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <EmptyRow colSpan={5} message="Loading commission summary…" />
              ) : agentRows.length === 0 ? (
                <EmptyRow
                  colSpan={5}
                  message="No commission data yet. Accrue commissions from CRM payments or closed sales."
                />
              ) : (
                agentRows.map((row) => (
                  <tr
                    key={row.agentId}
                    className="transition hover:bg-stone-50/80 dark:hover:bg-stone-800/30"
                  >
                    <Td>
                      <Link
                        href={`/dashboard/agents/field/${row.agentId}`}
                        className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                      >
                        {row.agentName}
                      </Link>
                    </Td>
                    <Td className="text-right tabular-nums font-medium">
                      {formatAgentMoney(row.earned)}
                    </Td>
                    <Td className="text-right tabular-nums">
                      {formatAgentMoney(row.paid)}
                    </Td>
                    <Td className="text-right tabular-nums text-amber-700 dark:text-amber-400">
                      {formatAgentMoney(row.pending)}
                    </Td>
                    <Td className="text-right tabular-nums">
                      {formatAgentMoney(row.payoutsPaid)}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-stone-50/50 p-4 dark:border-white/10 dark:bg-stone-900/30">
          <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            Earned vs paid (Jan–Dec)
          </p>
          {loading ? (
            <div className="mt-4 h-56 animate-pulse rounded-xl bg-stone-200/60 dark:bg-stone-800" />
          ) : chartData.length === 0 ? (
            <p className="mt-6 text-sm text-stone-500">
              Chart appears when commissions are recorded.
            </p>
          ) : (
            <AgentsCommissionBarChart data={chartData} />
          )}
        </div>
      </div>
    </div>
  );
}

type RecentActivityRow =
  | {
      kind: 'commission';
      id: string;
      sortAt: number;
      agentName: string;
      reference: string;
      label: string;
      amount: string;
      status: string;
    }
  | {
      kind: 'payout';
      id: string;
      sortAt: number;
      agentName: string;
      reference: string;
      label: string;
      amount: string;
      status: string;
    };

function commissionStatusClass(status: string) {
  switch (status) {
    case 'paid':
      return 'agents-brickline-status agents-brickline-status--paid';
    case 'approved':
      return 'agents-brickline-status agents-brickline-status--approved';
    case 'accrued':
      return 'agents-brickline-status agents-brickline-status--accrued';
    default:
      return 'agents-brickline-status agents-brickline-status--draft';
  }
}

function payoutStatusClass(status: string) {
  if (status === 'paid') {
    return 'agents-brickline-status agents-brickline-status--paid';
  }
  if (status === 'draft') {
    return 'agents-brickline-status agents-brickline-status--draft';
  }
  return 'agents-brickline-status agents-brickline-status--approved';
}

function RecentCommissionsAndPayoutsTable({
  commissions,
  payouts,
  loading,
}: {
  commissions: PropertyAgentCommissionDto[];
  payouts: PropertyAgentPayoutDto[];
  loading: boolean;
}) {
  const rows = useMemo(() => {
    const items: RecentActivityRow[] = [
      ...commissions.map((row) => ({
        kind: 'commission' as const,
        id: row.id,
        sortAt: new Date(row.accruedAt).getTime(),
        agentName: row.agentName,
        reference: row.reference,
        label:
          row.listingTitle ??
          row.propertyName ??
          row.description ??
          'Commission',
        amount: row.commissionAmount,
        status: row.status,
      })),
      ...payouts.map((row) => ({
        kind: 'payout' as const,
        id: row.id,
        sortAt: new Date(row.paidAt ?? row.createdAt).getTime(),
        agentName: row.agentName,
        reference: row.reference,
        label:
          row.commissionCount != null
            ? `${row.commissionCount} commission${row.commissionCount === 1 ? '' : 's'}`
            : 'Payout run',
        amount: row.totalAmount,
        status: row.status,
      })),
    ];
    return items.sort((a, b) => b.sortAt - a.sortAt).slice(0, 12);
  }, [commissions, payouts]);

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-600/15 bg-white/60 dark:border-brand-500/20 dark:bg-stone-900/40">
      <div className="border-b border-brand-600/10 bg-gradient-to-r from-brand-600/[0.07] to-transparent px-4 py-3 sm:px-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
          Recent activity
        </p>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          Latest commissions earned and payout runs
        </p>
      </div>
      <Table>
        <thead>
          <tr className="bg-stone-50/90 text-xs dark:bg-stone-800/50">
            <Th>Date</Th>
            <Th>Type</Th>
            <Th>Agent</Th>
            <Th>Reference</Th>
            <Th>Details</Th>
            <Th className="text-right">Amount</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <EmptyRow colSpan={7} message="Loading recent activity…" />
          ) : rows.length === 0 ? (
            <EmptyRow
              colSpan={7}
              message="No commissions or payouts yet. Run pnpm db:seed:agents-demo to load demo data."
            />
          ) : (
            rows.map((row) => (
              <tr
                key={`${row.kind}-${row.id}`}
                className="transition hover:bg-brand-600/[0.03] dark:hover:bg-brand-500/5"
              >
                <Td className="whitespace-nowrap text-xs text-stone-500">
                  {new Date(row.sortAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </Td>
                <Td>
                  <span
                    className={cn(
                      'agents-brickline-type-pill',
                      row.kind === 'commission'
                        ? 'agents-brickline-type-pill--commission'
                        : 'agents-brickline-type-pill--payout',
                    )}
                  >
                    {row.kind === 'commission' ? 'Earned' : 'Payout'}
                  </span>
                </Td>
                <Td className="font-medium text-stone-800 dark:text-stone-100">
                  {row.agentName}
                </Td>
                <Td className="font-mono text-xs text-stone-600 dark:text-stone-300">
                  {row.reference}
                </Td>
                <Td className="max-w-[12rem] truncate text-sm text-stone-600 dark:text-stone-400">
                  {row.label}
                </Td>
                <Td className="text-right font-semibold tabular-nums text-stone-900 dark:text-stone-50">
                  {formatAgentMoney(row.amount)}
                </Td>
                <Td>
                  <span
                    className={
                      row.kind === 'commission'
                        ? commissionStatusClass(row.status)
                        : payoutStatusClass(row.status)
                    }
                  >
                    {row.status.replace(/_/g, ' ')}
                  </span>
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}

function SummaryStat({
  label,
  value,
  hint,
  loading,
}: {
  label: string;
  value: string;
  hint?: string;
  loading?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white px-4 py-3 dark:border-white/10 dark:bg-stone-900/50">
      <p className="text-xs font-medium text-stone-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-stone-900 dark:text-stone-50">
        {loading ? '—' : value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-[11px] text-stone-400">{hint}</p>
      ) : null}
    </div>
  );
}

function HotLeadCard({ lead }: { lead: CrmLeadDto }) {
  const name =
    [lead.firstName, lead.lastName].filter(Boolean).join(' ') ||
    lead.contactName ||
    lead.title;
  const score = Math.min(
    99,
    70 +
      (lead.value
        ? Math.min(20, Math.round(Number(lead.value) / 1_000_000))
        : 0),
  );
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
        Hot lead spotlight
      </p>
      <div className="mt-4 flex gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-lg font-bold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
          {name.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-stone-900 dark:text-stone-50">
            {name}
          </p>
          <p className="text-xs text-stone-500">{lead.pipelineStageLabel}</p>
          <span className="agents-brickline-pill mt-2 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
            {score}% match
          </span>
        </div>
      </div>
      <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
        {lead.notes?.trim() ||
          `${lead.title} — ready for agent follow-up and listing match.`}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href={`/dashboard/crm/leads/${lead.id}`}
          className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:bg-stone-800 dark:text-stone-100"
        >
          <Mail className="h-3.5 w-3.5" />
          Open lead
        </Link>
        <Link
          href="/dashboard/agents/assignments"
          className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
        >
          Assign agent
        </Link>
      </div>
    </>
  );
}

function ScheduleTimeBlock({
  time,
  title,
  subtitle,
  className,
}: {
  time: string;
  title: string;
  subtitle: string | null;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs font-semibold tabular-nums text-stone-400">
        {time}
      </p>
      <p className="font-medium text-stone-900 dark:text-stone-50">{title}</p>
      {subtitle ? <p className="text-xs text-stone-500">{subtitle}</p> : null}
    </div>
  );
}
