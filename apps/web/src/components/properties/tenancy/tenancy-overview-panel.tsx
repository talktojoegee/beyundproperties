'use client';

import { useLeases, useProperties, useResidents } from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  StatCard,
  formatCurrency,
} from '@saas/ui';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  DoorOpen,
  FileText,
  Home,
  LogOut,
  Plus,
  TrendingUp,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import {
  TenancyLeaseActivityLineChart,
  TenancyLeaseStatusDonutChart,
  TenancyOccupancyBarChart,
} from './tenancy-overview-charts';
import {
  TenancyActivityItem,
  buildLeaseActivityTrend,
  buildLeaseStatusCounts,
  buildOccupancyBreakdown,
  buildTenancyActivities,
  buildUpcomingRenewals,
  formatRelativeTime,
  sumActiveLeaseRent,
} from './tenancy-overview-utils';
import { daysUntilDate, formatLeaseDate, isRenewalDue } from './tenancy-shared';

const ACTIVITY_ICONS: Record<TenancyActivityItem['kind'], typeof CheckCircle2> =
  {
    activated: CheckCircle2,
    draft: Clock3,
    terminated: LogOut,
    renewal: CalendarClock,
  };

const ACTIVITY_COLORS: Record<TenancyActivityItem['kind'], string> = {
  activated: 'text-green-600 bg-green-50 dark:bg-green-950/40',
  draft: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40',
  terminated: 'text-red-600 bg-red-50 dark:bg-red-950/40',
  renewal: 'text-brand-600 bg-brand-50 dark:bg-brand-950/40',
};

function OverviewSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[120px] rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-[320px] rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}

export function TenancyOverviewPanel() {
  const { data: residents, isLoading: residentsLoading } = useResidents({
    page: 1,
    limit: 100,
  });
  const { data: activeLeases, isLoading: activeLoading } = useLeases({
    page: 1,
    limit: 100,
    status: 'active',
  });
  const { data: draftLeases, isLoading: draftLoading } = useLeases({
    page: 1,
    limit: 1,
    status: 'draft',
  });
  const { data: expiredLeases, isLoading: expiredLoading } = useLeases({
    page: 1,
    limit: 1,
    status: 'expired',
  });
  const { data: terminatedLeases, isLoading: terminatedLoading } = useLeases({
    page: 1,
    limit: 1,
    status: 'terminated',
  });
  const { data: allLeases, isLoading: allLeasesLoading } = useLeases({
    page: 1,
    limit: 100,
  });
  const { data: properties, isLoading: propertiesLoading } = useProperties({
    page: 1,
    limit: 100,
  });

  const isLoading =
    residentsLoading ||
    activeLoading ||
    draftLoading ||
    expiredLoading ||
    terminatedLoading ||
    allLeasesLoading ||
    propertiesLoading;

  const metrics = useMemo(() => {
    const tenantCount = residents?.meta.total ?? 0;
    const occupiedUnits = activeLeases?.meta.total ?? 0;
    const pendingMoveIns = draftLeases?.meta.total ?? 0;
    const totalUnits =
      properties?.data.reduce((sum, property) => sum + property.unitCount, 0) ??
      0;
    const vacantEstimate = Math.max(totalUnits - occupiedUnits, 0);
    const renewalsDue =
      activeLeases?.data.filter((lease) => isRenewalDue(lease)).length ?? 0;
    const monthlyRent = sumActiveLeaseRent(activeLeases?.data ?? []);
    const occupancyRate =
      totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : null;

    const statusCounts = buildLeaseStatusCounts({
      draft: draftLeases?.meta.total ?? 0,
      active: occupiedUnits,
      expired: expiredLeases?.meta.total ?? 0,
      terminated: terminatedLeases?.meta.total ?? 0,
    });

    const occupancyBreakdown = buildOccupancyBreakdown({
      occupied: occupiedUnits,
      pendingMoveIn: pendingMoveIns,
      vacant: vacantEstimate,
    });

    const activityTrend = buildLeaseActivityTrend(allLeases?.data ?? []);
    const recentActivities = buildTenancyActivities(allLeases?.data ?? []);
    const upcomingRenewals = buildUpcomingRenewals(activeLeases?.data ?? []);

    const tenantsWithLeases =
      residents?.data.filter((resident) => resident.activeLeases > 0).length ??
      0;

    return {
      tenantCount,
      occupiedUnits,
      pendingMoveIns,
      vacantEstimate,
      renewalsDue,
      monthlyRent,
      occupancyRate,
      statusCounts,
      occupancyBreakdown,
      activityTrend,
      recentActivities,
      upcomingRenewals,
      tenantsWithLeases,
      totalUnits,
    };
  }, [
    residents,
    activeLeases,
    draftLeases,
    expiredLeases,
    terminatedLeases,
    allLeases,
    properties,
  ]);

  if (isLoading) {
    return <OverviewSkeleton />;
  }

  const {
    tenantCount,
    occupiedUnits,
    pendingMoveIns,
    vacantEstimate,
    renewalsDue,
    monthlyRent,
    occupancyRate,
    statusCounts,
    occupancyBreakdown,
    activityTrend,
    recentActivities,
    upcomingRenewals,
    tenantsWithLeases,
    totalUnits,
  } = metrics;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Tenancy overview"
          description={
            pendingMoveIns > 0 || renewalsDue > 0
              ? `${pendingMoveIns} pending move-in${pendingMoveIns === 1 ? '' : 's'} · ${renewalsDue} renewal${renewalsDue === 1 ? '' : 's'} due in 90 days`
              : 'Track tenants, lease agreements, occupancy, and renewals across your portfolio.'
          }
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/properties/tenancy/tenants">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Add tenant
                </Button>
              </Link>
              <Link href="/dashboard/properties/tenancy/leases">
                <Button variant="outline" size="sm">
                  <FileText className="h-4 w-4" />
                  New lease
                </Button>
              </Link>
              <Link href="/dashboard/properties/tenancy/move-in-out">
                <Button variant="outline" size="sm">
                  <Clock3 className="h-4 w-4" />
                  Move-in/out ({pendingMoveIns})
                </Button>
              </Link>
            </div>
          }
        />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/dashboard/properties/tenancy/tenants" className="block">
          <StatCard
            label="Tenants"
            value={String(tenantCount)}
            hint={`${tenantsWithLeases} with active leases`}
            icon={<Users className="h-5 w-5" />}
          />
        </Link>
        <Link href="/dashboard/properties/tenancy/occupancy" className="block">
          <StatCard
            label="Active leases"
            value={String(occupiedUnits)}
            hint={
              occupancyRate !== null
                ? `${occupancyRate}% occupancy`
                : 'Occupied units'
            }
            icon={<FileText className="h-5 w-5" />}
          />
        </Link>
        <Link
          href="/dashboard/properties/tenancy/vacant-units"
          className="block"
        >
          <StatCard
            label="Est. vacant units"
            value={String(vacantEstimate)}
            hint={`${totalUnits} total units`}
            icon={<DoorOpen className="h-5 w-5" />}
          />
        </Link>
        <Link href="/dashboard/properties/tenancy/renewals" className="block">
          <StatCard
            label="Renewals due (90d)"
            value={String(renewalsDue)}
            hint="Expiring soon"
            icon={<CalendarClock className="h-5 w-5" />}
          />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Monthly rent (active)
              </p>
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(monthlyRent)}
              </p>
            </div>
          </div>
        </Card>
        <Link href="/dashboard/properties/tenancy/move-in-out">
          <Card className="p-4 transition hover:shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Clock3 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Pending move-ins
                  </p>
                  <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {pendingMoveIns}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </div>
          </Card>
        </Link>
        <Link href="/dashboard/properties/tenancy/vacant-units">
          <Card className="p-4 transition hover:shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Vacant units
                  </p>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Browse availability by building
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </div>
          </Card>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Leases by status"
            description="Draft, active, expired, and terminated"
          />
          <CardBody>
            <TenancyLeaseStatusDonutChart items={statusCounts} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Occupancy mix"
            description="Occupied, pending move-in, and vacant units"
          />
          <CardBody>
            <TenancyOccupancyBarChart items={occupancyBreakdown} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Lease activity"
            description="Move-ins, activations, and terminations (14 days)"
            action={
              <Link href="/dashboard/properties/tenancy/leases">
                <Button variant="outline" size="sm">
                  All leases
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            }
          />
          <CardBody>
            <TenancyLeaseActivityLineChart items={activityTrend} />
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent activity"
            description="Latest lease and occupancy events"
            action={
              <Link href="/dashboard/properties/tenancy/leases">
                <Button variant="outline" size="sm">
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            }
          />
          <CardBody>
            {recentActivities.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No lease activity yet. Create a tenant and draft lease to get
                started.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200/80 dark:divide-slate-700/80">
                {recentActivities.map((item) => {
                  const Icon = ACTIVITY_ICONS[item.kind];
                  const colorClass = ACTIVITY_COLORS[item.kind];

                  return (
                    <li
                      key={item.id}
                      className="flex gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        <p className="truncate text-sm text-slate-500">
                          {item.detail}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs text-slate-400">
                        {formatRelativeTime(item.at)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Upcoming renewals"
            description="Active leases expiring within 90 days"
            action={
              <Link href="/dashboard/properties/tenancy/renewals">
                <Button variant="outline" size="sm">
                  View all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            }
          />
          <CardBody>
            {upcomingRenewals.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No renewals due in the next 90 days.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200/80 dark:divide-slate-700/80">
                {upcomingRenewals.map((lease) => {
                  const daysLeft = daysUntilDate(lease.endDate);

                  return (
                    <li
                      key={lease.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {lease.residentName}
                        </p>
                        <p className="text-sm text-slate-500">
                          Unit {lease.unitNumber} · ends{' '}
                          {formatLeaseDate(lease.endDate)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                        {daysLeft ?? '—'}d left
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      {(pendingMoveIns > 0 || renewalsDue > 0) && (
        <Card>
          <CardHeader
            title="Attention needed"
            description="Items that may require follow-up this week."
          />
          <CardBody className="space-y-3">
            {pendingMoveIns > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 px-4 py-3 dark:border-slate-700/80">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {pendingMoveIns} draft lease
                    {pendingMoveIns === 1 ? '' : 's'} awaiting activation
                  </p>
                  <p className="text-sm text-slate-500">
                    Activate leases after move-in is complete.
                  </p>
                </div>
                <Link href="/dashboard/properties/tenancy/move-in-out">
                  <Button size="sm" variant="secondary">
                    Review
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : null}
            {renewalsDue > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 px-4 py-3 dark:border-slate-700/80">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {renewalsDue} lease{renewalsDue === 1 ? '' : 's'} expiring
                    within 90 days
                  </p>
                  <p className="text-sm text-slate-500">
                    Start renewal conversations early to reduce vacancy.
                  </p>
                </div>
                <Link href="/dashboard/properties/tenancy/renewals">
                  <Button size="sm" variant="secondary">
                    View renewals
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : null}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Ready to onboard a tenant?
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add a tenant, create a draft lease, then activate after move-in to
              update occupancy.
            </p>
          </div>
          <Link href="/dashboard/properties/tenancy/leases">
            <Button>
              Create lease
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
