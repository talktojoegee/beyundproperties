'use client';

import { CRM_NAV_OPERATIONS, flattenCrmNav } from '@saas/constants';
import {
  useCrmActivities,
  useCrmPipelineBoard,
  useCrmStats,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
  CurrencyDisplay,
  EmptyRow,
  Table,
  Td,
  Th,
  cn,
} from '@saas/ui';
import {
  Activity,
  ArrowRight,
  Kanban,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import {
  buildLeadsBySourceFromBoard,
  buildPipelineByStageFromBoard,
  getActivityTypeLabel,
  getCrmAvgDealValue,
  getLeadSourceLabel,
  getStageBadgeTone,
  pipelineStatsHaveCounts,
} from '../../../lib/crm-utils';
import {
  CrmDealOutcomeDonutChart,
  CrmLeadSourcePieChart,
  CrmPipelineBarChart,
} from '../../../components/crm/crm-dashboard-charts';

function GlassCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('glass-card rounded-3xl', className)}>{children}</div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: typeof Users;
  tone?: 'brand' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
}) {
  const tones = {
    brand: 'bg-brand-500/10 text-brand-600 ring-brand-500/20',
    blue: 'bg-sky-500/10 text-sky-600 ring-sky-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/20',
    violet: 'bg-violet-500/10 text-violet-600 ring-violet-500/20',
  };

  return (
    <GlassCard className="p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_48px_-16px_rgba(15,23,42,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {hint}
            </p>
          ) : null}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1',
            tones[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </GlassCard>
  );
}

function formatActivityType(type: string): string {
  return getActivityTypeLabel(type);
}

export default function CrmOverviewPage() {
  const { data: stats, isLoading } = useCrmStats();
  const { data: activities, isLoading: activitiesLoading } = useCrmActivities({
    page: 1,
    limit: 6,
  });

  const hasDealData =
    (stats?.totalLeads ?? 0) > 0 ||
    (stats?.openLeads ?? 0) + (stats?.wonLeads ?? 0) + (stats?.lostLeads ?? 0) >
      0;

  const { data: pipelineBoard, isLoading: boardLoading } = useCrmPipelineBoard(
    !isLoading && hasDealData,
  );

  const pipelineByStage = stats?.pipelineByStage ?? [];
  const leadsBySource = stats?.leadsBySource ?? [];
  const recentLeads = stats?.recentLeads ?? [];
  const avgDealValue = getCrmAvgDealValue(stats);

  const chartPipelineByStage = useMemo(() => {
    if (pipelineBoard?.length) {
      return buildPipelineByStageFromBoard(pipelineBoard);
    }
    return pipelineByStage;
  }, [pipelineBoard, pipelineByStage]);

  const chartLeadsBySource = useMemo(() => {
    if (pipelineBoard?.length) {
      const fromBoard = buildLeadsBySourceFromBoard(pipelineBoard);
      if (fromBoard.length > 0) {
        return fromBoard;
      }
    }
    return leadsBySource;
  }, [pipelineBoard, leadsBySource]);

  const chartsLoading =
    isLoading ||
    (hasDealData &&
      boardLoading &&
      !pipelineStatsHaveCounts(chartPipelineByStage));

  const quickLinks = flattenCrmNav(CRM_NAV_OPERATIONS).filter(
    (item) => item.id !== 'crm-overview',
  );

  return (
    <>
      <PageHeader
        title="CRM Dashboard"
        description="Pipeline performance, contacts, and sales activity at a glance"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/crm/leads/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add lead
              </Button>
            </Link>
            <Link href="/dashboard/crm/pipeline">
              <Button variant="outline">View pipeline</Button>
            </Link>
          </div>
        }
      />

      <GlassCard className="relative mb-6 overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-500/10 via-transparent to-violet-500/10" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Pipeline value
            </p>
            <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              {isLoading ? (
                '—'
              ) : (
                <CurrencyDisplay value={stats?.pipelineValue ?? '0'} />
              )}
            </p>
            <p className="mt-3 max-w-xl text-sm text-slate-600 dark:text-slate-300">
              {isLoading ? (
                'Loading pipeline summary…'
              ) : (
                <>
                  {stats?.openLeads ?? 0} open leads · avg deal{' '}
                  <CurrencyDisplay
                    value={avgDealValue}
                    className="font-semibold text-slate-800 dark:text-slate-200"
                  />
                </>
              )}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-white/50 bg-white/40 px-4 py-3 text-center backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Win rate
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-600">
                {isLoading ? '—' : `${stats?.winRate ?? 0}%`}
              </p>
            </div>
            <div className="rounded-2xl border border-white/50 bg-white/40 px-4 py-3 text-center backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Won
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {isLoading ? '—' : (stats?.wonLeads ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/50 bg-white/40 px-4 py-3 text-center backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Lost
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {isLoading ? '—' : (stats?.lostLeads ?? 0)}
              </p>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard
          label="Open leads"
          value={isLoading ? '—' : (stats?.openLeads ?? 0)}
          hint={`${stats?.totalLeads ?? 0} total`}
          icon={Kanban}
          tone="brand"
        />
        <KpiCard
          label="Contacts"
          value={isLoading ? '—' : (stats?.totalContacts ?? 0)}
          hint="People & organizations"
          icon={Users}
          tone="blue"
        />
        <KpiCard
          label="New this month"
          value={isLoading ? '—' : (stats?.newLeadsThisMonth ?? 0)}
          hint="Fresh opportunities"
          icon={UserPlus}
          tone="violet"
        />
        <KpiCard
          label="Won deals"
          value={isLoading ? '—' : (stats?.wonLeads ?? 0)}
          hint="Closed successfully"
          icon={TrendingUp}
          tone="emerald"
        />
        <KpiCard
          label="Lost deals"
          value={isLoading ? '—' : (stats?.lostLeads ?? 0)}
          hint="Closed unsuccessfully"
          icon={TrendingDown}
          tone="rose"
        />
        <KpiCard
          label="Avg deal size"
          value={isLoading ? '—' : <CurrencyDisplay value={avgDealValue} />}
          hint="Open pipeline average"
          icon={Wallet}
          tone="amber"
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <GlassCard className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Pipeline by stage
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Open leads per stage
              </p>
            </div>
            <Link
              href="/dashboard/crm/pipeline"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Board
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {chartsLoading ? (
            <p className="text-sm text-slate-500">Loading chart…</p>
          ) : (
            <CrmPipelineBarChart stages={chartPipelineByStage} />
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Deal outcomes
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Open, won, and lost distribution
            </p>
          </div>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading chart…</p>
          ) : (
            <CrmDealOutcomeDonutChart
              openLeads={stats?.openLeads ?? 0}
              wonLeads={stats?.wonLeads ?? 0}
              lostLeads={stats?.lostLeads ?? 0}
            />
          )}
        </GlassCard>

        <GlassCard className="p-5">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Lead sources
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Where opportunities come from
            </p>
          </div>
          {chartsLoading ? (
            <p className="text-sm text-slate-500">Loading chart…</p>
          ) : (
            <CrmLeadSourcePieChart sources={chartLeadsBySource} />
          )}
        </GlassCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <GlassCard className="overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-white/40 px-5 py-4 dark:border-white/5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Recent leads
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Latest updates across your pipeline
              </p>
            </div>
            <Link
              href="/dashboard/crm/leads"
              className="text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              View all
            </Link>
          </div>
          <Table striped>
            <thead>
              <tr>
                <Th>Lead</Th>
                <Th>Stage</Th>
                <Th>Source</Th>
                <Th>Value</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={4} message="Loading leads…" />
              ) : recentLeads.length === 0 ? (
                <EmptyRow colSpan={4} message="No leads yet" />
              ) : (
                recentLeads.map((lead) => (
                  <tr key={lead.id}>
                    <Td>
                      <Link
                        href={`/dashboard/crm/leads/${lead.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {lead.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {lead.contactName ?? 'No contact'}
                      </p>
                    </Td>
                    <Td>
                      <Badge tone={getStageBadgeTone(lead.pipelineStageColor)}>
                        {lead.pipelineStageLabel}
                      </Badge>
                    </Td>
                    <Td>{getLeadSourceLabel(lead.source)}</Td>
                    <Td>
                      {lead.value ? (
                        <CurrencyDisplay value={lead.value} />
                      ) : (
                        '—'
                      )}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </GlassCard>

        <div className="space-y-4">
          <GlassCard className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <Target className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Quick actions
              </h2>
            </div>
            <div className="grid gap-2">
              {quickLinks.map((item) => (
                <Link
                  key={item.id}
                  href={`/dashboard${item.href}`}
                  className="flex items-center justify-between rounded-2xl border border-white/50 bg-white/40 px-4 py-3 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {item.label}
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-brand-600" />
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Recent activity
                </h2>
              </div>
              <Link
                href="/dashboard/crm/activities"
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {activitiesLoading ? (
                <p className="text-sm text-slate-500">Loading activity…</p>
              ) : (activities?.data.length ?? 0) === 0 ? (
                <p className="text-sm text-slate-500">No activity logged yet</p>
              ) : (
                activities?.data.map((activity) => (
                  <div
                    key={activity.id}
                    className="rounded-2xl border border-white/50 bg-white/40 px-4 py-3 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="gray" className="capitalize">
                        {formatActivityType(activity.type)}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        {new Date(activity.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                      {activity.subject}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {activity.createdByName ?? 'Unknown user'}
                      {activity.leadTitle
                        ? ` · ${activity.leadTitle}`
                        : activity.contactName
                          ? ` · ${activity.contactName}`
                          : ''}
                    </p>
                    {activity.body ? (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {activity.body}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
}
