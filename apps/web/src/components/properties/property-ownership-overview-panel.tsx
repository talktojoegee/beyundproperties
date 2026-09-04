'use client';

import { usePropertyOwnershipOverview } from '@saas/hooks';
import { Button, Card, CardBody, CardHeader, StatCard } from '@saas/ui';
import {
  ArrowRight,
  ArrowRightLeft,
  Building2,
  Clock3,
  FileStack,
  Layers,
  Plus,
  ScrollText,
  Users,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import {
  OwnershipAuditActivityLineChart,
  OwnershipRequestsStatusDonutChart,
  OwnershipRequestsTypeBarChart,
} from './property-ownership-overview-charts';

function OverviewSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[120px] rounded-2xl bg-slate-100 dark:bg-slate-800"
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
    </div>
  );
}

export function PropertyOwnershipOverviewPanel() {
  const { data, isLoading } = usePropertyOwnershipOverview();

  if (isLoading) {
    return <OverviewSkeleton />;
  }

  const pending = data?.pendingRequests ?? 0;
  const transfers = data?.recentTransfers ?? 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Ownership overview"
          description={
            pending > 0
              ? `${pending} request${pending === 1 ? '' : 's'} awaiting review. Track owners, allocations, and approval workflows.`
              : 'Track owners, allocations, co-ownership splits, and approval workflows.'
          }
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/properties/allocation">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  New allocation
                </Button>
              </Link>
              <Link href="/dashboard/properties/allocation/pending">
                <Button variant="outline" size="sm">
                  <Clock3 className="h-4 w-4" />
                  Pending ({pending})
                </Button>
              </Link>
              <Link href="/dashboard/audit-trail">
                <Button variant="outline" size="sm">
                  <ScrollText className="h-4 w-4" />
                  Audit trail
                </Button>
              </Link>
            </div>
          }
        />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/dashboard/properties/owners" className="block">
          <StatCard
            label="Property owners"
            value={data?.ownerCount ?? 0}
            hint="Contacts with allocations"
            icon={<Users className="h-5 w-5" />}
          />
        </Link>
        <Link href="/dashboard/properties/ownership-records" className="block">
          <StatCard
            label="Active allocations"
            value={data?.activeRecords ?? 0}
            hint="Property–owner links"
            icon={<Layers className="h-5 w-5" />}
          />
        </Link>
        <Link
          href="/dashboard/properties/ownership/co-ownership"
          className="block"
        >
          <StatCard
            label="Co-owned properties"
            value={data?.coOwnedProperties ?? 0}
            hint="Multiple owners per asset"
            icon={<UsersRound className="h-5 w-5" />}
          />
        </Link>
        <Link href="/dashboard/properties/allocation/pending" className="block">
          <StatCard
            label="Pending approvals"
            value={pending}
            hint="Awaiting review"
            icon={<Clock3 className="h-5 w-5" />}
          />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Transfers (30d)
              </p>
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {transfers}
              </p>
            </div>
          </div>
        </Card>
        <Link href="/dashboard/properties/allocation/requests">
          <Card className="p-4 transition hover:shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <FileStack className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    All requests
                  </p>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    View full approval history
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </div>
          </Card>
        </Link>
        <Link href="/dashboard/properties/ownership-records">
          <Card className="p-4 transition hover:shadow-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Ownership records
                  </p>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Browse live allocations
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
            title="Requests by status"
            description="Pending, approved, rejected, and cancelled"
          />
          <CardBody>
            <OwnershipRequestsStatusDonutChart
              items={data?.requestsByStatus ?? []}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Requests by type"
            description="Allocation, deallocation, update, and transfer"
          />
          <CardBody>
            <OwnershipRequestsTypeBarChart items={data?.requestsByType ?? []} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Audit activity"
            description="Tenant-scoped events over the last 14 days"
            action={
              <Link href="/dashboard/audit-trail">
                <Button variant="outline" size="sm">
                  View trail
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            }
          />
          <CardBody>
            <OwnershipAuditActivityLineChart
              items={data?.auditActivityTrend ?? []}
            />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Ready to allocate a property?
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Submit ownership from CRM contacts, attach documents, and route
              through approval.
            </p>
          </div>
          <Link href="/dashboard/properties/allocation">
            <Button>
              Start allocation
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardBody>
      </Card>
    </div>
  );
}
