'use client';

import type { PropertyAgentsStatsDto } from '@saas/types';
import type { ReactNode } from 'react';
import { ColorStatCard, cn } from '@saas/ui';
import {
  BadgeCheck,
  Banknote,
  CircleDashed,
  CircleOff,
  ClipboardList,
  PauseCircle,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';

function StatGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

function loadingSkeleton() {
  return (
    <StatGrid className="mb-6">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-[7.25rem] animate-pulse rounded-2xl border border-slate-200/80 bg-slate-100/80 dark:border-white/10 dark:bg-slate-800/50"
        />
      ))}
    </StatGrid>
  );
}

function formatCount(value: number) {
  return value.toLocaleString();
}

export function AgentsDirectoryStatCards({
  stats,
  loading,
  activeFilter,
  onFilterChange,
}: {
  stats?: PropertyAgentsStatsDto;
  loading: boolean;
  activeFilter: string;
  onFilterChange: (status: string) => void;
}) {
  if (loading && !stats) {
    return loadingSkeleton();
  }
  const s = stats?.agents;
  return (
    <StatGrid className="mb-6">
      <ColorStatCard
        label="All agents"
        value={formatCount(s?.total ?? 0)}
        hint="Registered sales agents"
        color="brand"
        icon={<Users className="h-5 w-5" />}
        active={activeFilter === ''}
        onClick={() => onFilterChange('')}
      />
      <ColorStatCard
        label="Active"
        value={formatCount(s?.active ?? 0)}
        hint="Available for assignments"
        color="emerald"
        icon={<UserCheck className="h-5 w-5" />}
        active={activeFilter === 'active'}
        onClick={() => onFilterChange('active')}
      />
      <ColorStatCard
        label="Inactive"
        value={formatCount(s?.inactive ?? 0)}
        color="gray"
        icon={<CircleOff className="h-5 w-5" />}
        active={activeFilter === 'inactive'}
        onClick={() => onFilterChange('inactive')}
      />
      <ColorStatCard
        label="Suspended"
        value={formatCount(s?.suspended ?? 0)}
        color="rose"
        icon={<PauseCircle className="h-5 w-5" />}
        active={activeFilter === 'suspended'}
        onClick={() => onFilterChange('suspended')}
      />
    </StatGrid>
  );
}

export function AgentsAssignmentsStatCards({
  stats,
  loading,
  activeFilter,
  onFilterChange,
}: {
  stats?: PropertyAgentsStatsDto;
  loading: boolean;
  activeFilter: string;
  onFilterChange: (status: string) => void;
}) {
  if (loading && !stats) {
    return loadingSkeleton();
  }
  const s = stats?.assignments;
  return (
    <StatGrid className="mb-6">
      <ColorStatCard
        label="All assignments"
        value={formatCount(s?.total ?? 0)}
        hint="Properties & listings"
        color="brand"
        icon={<ClipboardList className="h-5 w-5" />}
        active={activeFilter === ''}
        onClick={() => onFilterChange('')}
      />
      <ColorStatCard
        label="Active"
        value={formatCount(s?.active ?? 0)}
        hint="Deals in progress"
        color="emerald"
        icon={<BadgeCheck className="h-5 w-5" />}
        active={activeFilter === 'active'}
        onClick={() => onFilterChange('active')}
      />
      <ColorStatCard
        label="Completed"
        value={formatCount(s?.completed ?? 0)}
        color="blue"
        icon={<CircleDashed className="h-5 w-5" />}
        active={activeFilter === 'completed'}
        onClick={() => onFilterChange('completed')}
      />
      <ColorStatCard
        label="Cancelled"
        value={formatCount(s?.cancelled ?? 0)}
        color="rose"
        icon={<CircleOff className="h-5 w-5" />}
        active={activeFilter === 'cancelled'}
        onClick={() => onFilterChange('cancelled')}
      />
    </StatGrid>
  );
}

export function AgentsCommissionsStatCards({
  stats,
  loading,
  activeFilter,
  onFilterChange,
  formatMoney,
}: {
  stats?: PropertyAgentsStatsDto;
  loading: boolean;
  activeFilter: string;
  onFilterChange: (status: string) => void;
  formatMoney: (value: string) => string;
}) {
  if (loading && !stats) {
    return loadingSkeleton();
  }
  const s = stats?.commissions;
  return (
    <StatGrid className="mb-6">
      <ColorStatCard
        label="All commissions"
        value={formatCount(s?.total ?? 0)}
        hint={`Pending ${formatMoney(s?.pendingAmount ?? '0')}`}
        color="brand"
        icon={<Banknote className="h-5 w-5" />}
        active={activeFilter === ''}
        onClick={() => onFilterChange('')}
      />
      <ColorStatCard
        label="Accrued"
        value={formatCount(s?.accrued ?? 0)}
        hint="Awaiting approval"
        color="amber"
        icon={<CircleDashed className="h-5 w-5" />}
        active={activeFilter === 'accrued'}
        onClick={() => onFilterChange('accrued')}
      />
      <ColorStatCard
        label="Approved"
        value={formatCount(s?.approved ?? 0)}
        hint="Ready for payout"
        color="blue"
        icon={<BadgeCheck className="h-5 w-5" />}
        active={activeFilter === 'approved'}
        onClick={() => onFilterChange('approved')}
      />
      <ColorStatCard
        label="Paid (YTD)"
        value={formatCount(s?.paid ?? 0)}
        hint={formatMoney(s?.paidYtdAmount ?? '0')}
        color="emerald"
        icon={<Banknote className="h-5 w-5" />}
        active={activeFilter === 'paid'}
        onClick={() => onFilterChange('paid')}
      />
    </StatGrid>
  );
}

export function AgentsPayoutsStatCards({
  stats,
  loading,
  activeFilter,
  onFilterChange,
  formatMoney,
}: {
  stats?: PropertyAgentsStatsDto;
  loading: boolean;
  activeFilter: string;
  onFilterChange: (status: string) => void;
  formatMoney: (value: string) => string;
}) {
  if (loading && !stats) {
    return loadingSkeleton();
  }
  const s = stats?.payouts;
  return (
    <StatGrid className="mb-6">
      <ColorStatCard
        label="All payout runs"
        value={formatCount(s?.total ?? 0)}
        color="brand"
        icon={<Wallet className="h-5 w-5" />}
        active={activeFilter === ''}
        onClick={() => onFilterChange('')}
      />
      <ColorStatCard
        label="Draft"
        value={formatCount(s?.draft ?? 0)}
        hint={formatMoney(s?.draftAmount ?? '0')}
        color="amber"
        icon={<CircleDashed className="h-5 w-5" />}
        active={activeFilter === 'draft'}
        onClick={() => onFilterChange('draft')}
      />
      <ColorStatCard
        label="Paid out"
        value={formatCount(s?.paid ?? 0)}
        hint={formatMoney(s?.paidAmount ?? '0')}
        color="emerald"
        icon={<BadgeCheck className="h-5 w-5" />}
        active={activeFilter === 'paid'}
        onClick={() => onFilterChange('paid')}
      />
      <ColorStatCard
        label="Total disbursed"
        value={formatMoney(s?.paidAmount ?? '0')}
        hint="Lifetime paid runs"
        color="brand"
        icon={<Wallet className="h-5 w-5" />}
      />
    </StatGrid>
  );
}
