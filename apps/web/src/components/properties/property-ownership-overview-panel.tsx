'use client';

import { usePropertyOwnershipOverview } from '@saas/hooks';
import { Button, ColorStatCard, cn } from '@saas/ui';
import {
  ArrowRight,
  ArrowRightLeft,
  Building2,
  Clock3,
  FileStack,
  Layers,
  PieChart,
  Plus,
  ScrollText,
  Sparkles,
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
      <div className="h-40 rounded-3xl bg-gradient-to-r from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-900" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[132px] rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-[320px] rounded-3xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}

function ChartPanel({
  title,
  description,
  accent,
  action,
  children,
}: {
  title: string;
  description: string;
  accent: 'rose' | 'violet' | 'sky' | 'emerald' | 'amber';
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const accents = {
    rose: 'from-rose-500/20 via-rose-500/5 to-transparent border-rose-200/60 dark:border-rose-500/20',
    violet:
      'from-violet-500/20 via-violet-500/5 to-transparent border-violet-200/60 dark:border-violet-500/20',
    sky: 'from-sky-500/20 via-sky-500/5 to-transparent border-sky-200/60 dark:border-sky-500/20',
    emerald:
      'from-emerald-500/20 via-emerald-500/5 to-transparent border-emerald-200/60 dark:border-emerald-500/20',
    amber:
      'from-amber-500/20 via-amber-500/5 to-transparent border-amber-200/60 dark:border-amber-500/20',
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border bg-white/80 p-5 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.25)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_28px_70px_-28px_rgba(15,23,42,0.3)] dark:bg-slate-900/70',
        accents[accent],
      )}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b',
          accents[accent],
        )}
      />
      <div className="relative mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        {action}
      </div>
      <div className="relative">{children}</div>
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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-violet-700 to-indigo-800 p-6 text-white shadow-[0_24px_80px_-24px_rgba(79,70,229,0.55)] sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-32 w-32 rounded-full bg-sky-300/10 blur-2xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-white/90 ring-1 ring-white/20">
              <Sparkles className="h-3.5 w-3.5" />
              Ownership intelligence
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Your portfolio ownership, beautifully in sync
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
              Track owners, allocations, co-ownership splits, and approval
              workflows from one vibrant command centre.
              {pending > 0 ? (
                <span className="mt-2 block font-medium text-amber-100">
                  {pending} request{pending === 1 ? '' : 's'} waiting for your
                  review.
                </span>
              ) : null}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Link href="/dashboard/properties/allocation">
              <Button className="border-0 bg-white text-brand-700 hover:bg-white/90">
                <Plus className="h-4 w-4" />
                New allocation
              </Button>
            </Link>
            <Link href="/dashboard/properties/allocation/pending">
              <Button
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <Clock3 className="h-4 w-4" />
                Pending ({pending})
              </Button>
            </Link>
            <Link href="/dashboard/audit-trail">
              <Button
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <ScrollText className="h-4 w-4" />
                Audit trail
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/dashboard/properties/owners" className="block">
          <ColorStatCard
            label="Property owners"
            value={data?.ownerCount ?? 0}
            hint="Contacts with allocations"
            color="brand"
            icon={<Users className="h-5 w-5" />}
          />
        </Link>
        <Link href="/dashboard/properties/ownership-records" className="block">
          <ColorStatCard
            label="Active allocations"
            value={data?.activeRecords ?? 0}
            hint="Property–owner links"
            color="blue"
            icon={<Layers className="h-5 w-5" />}
          />
        </Link>
        <Link
          href="/dashboard/properties/ownership/co-ownership"
          className="block"
        >
          <ColorStatCard
            label="Co-owned properties"
            value={data?.coOwnedProperties ?? 0}
            hint="Multiple owners per asset"
            color="violet"
            icon={<UsersRound className="h-5 w-5" />}
          />
        </Link>
        <Link href="/dashboard/properties/allocation/pending" className="block">
          <ColorStatCard
            label="Pending approvals"
            value={pending}
            hint="Awaiting review"
            color="amber"
            icon={<Clock3 className="h-5 w-5" />}
          />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-600">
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
        </div>
        <Link
          href="/dashboard/properties/allocation/requests"
          className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-900/50"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/15 p-2.5 text-violet-600">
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
        </Link>
        <Link
          href="/dashboard/properties/ownership-records"
          className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-900/50"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-sky-500/15 p-2.5 text-sky-600">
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
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartPanel
          title="Requests by status"
          description="Pending, approved, rejected, and cancelled"
          accent="amber"
        >
          <OwnershipRequestsStatusDonutChart
            items={data?.requestsByStatus ?? []}
          />
        </ChartPanel>

        <ChartPanel
          title="Requests by type"
          description="Allocation, deallocation, update, and transfer"
          accent="violet"
        >
          <OwnershipRequestsTypeBarChart items={data?.requestsByType ?? []} />
        </ChartPanel>

        <ChartPanel
          title="Audit activity"
          description="Tenant-scoped events over the last 14 days"
          accent="sky"
          action={
            <Link
              href="/dashboard/audit-trail"
              className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-300"
            >
              View trail
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <OwnershipAuditActivityLineChart
            items={data?.auditActivityTrend ?? []}
          />
        </ChartPanel>
      </div>

      <div className="rounded-3xl border border-dashed border-brand-200/80 bg-gradient-to-r from-brand-50/80 via-white to-violet-50/80 p-5 dark:border-brand-500/20 dark:from-brand-950/30 dark:via-slate-900 dark:to-violet-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-brand-500/10 p-3 text-brand-600">
              <PieChart className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Ready to allocate a property?
              </p>
              <p className="text-sm text-slate-500">
                Submit ownership from CRM contacts, attach documents, and route
                through approval.
              </p>
            </div>
          </div>
          <Link href="/dashboard/properties/allocation">
            <Button>
              Start allocation
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
