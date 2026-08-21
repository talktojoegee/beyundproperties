import { LeaseDto, LeaseStatusDto } from '@saas/types';
import { isRenewalDue } from './tenancy-shared';

export type TenancyActivityKind =
  | 'activated'
  | 'draft'
  | 'terminated'
  | 'renewal';

export type TenancyActivityItem = {
  id: string;
  at: string;
  kind: TenancyActivityKind;
  title: string;
  detail: string;
};

export type TenancyTrendPoint = {
  date: string;
  label: string;
  count: number;
};

const LEASE_STATUSES: LeaseStatusDto[] = [
  'draft',
  'active',
  'expired',
  'terminated',
];

export function buildLeaseStatusCounts(
  totals: Partial<Record<LeaseStatusDto, number>>,
) {
  return LEASE_STATUSES.map((status) => ({
    status,
    count: totals[status] ?? 0,
  }));
}

export function buildOccupancyBreakdown(params: {
  occupied: number;
  pendingMoveIn: number;
  vacant: number;
}) {
  return [
    { name: 'Occupied', count: params.occupied, fill: '#16a34a' },
    { name: 'Pending move-in', count: params.pendingMoveIn, fill: '#f59e0b' },
    { name: 'Vacant', count: params.vacant, fill: '#94a3b8' },
  ];
}

export function sumActiveLeaseRent(leases: LeaseDto[]) {
  return leases
    .filter((lease) => lease.status === 'active')
    .reduce(
      (sum, lease) => sum + (Number.parseFloat(lease.rentAmount) || 0),
      0,
    );
}

export function buildTenancyActivities(
  leases: LeaseDto[],
): TenancyActivityItem[] {
  const items: TenancyActivityItem[] = [];

  for (const lease of leases) {
    if (lease.signedAt) {
      items.push({
        id: `${lease.id}-activated`,
        at: lease.signedAt,
        kind: 'activated',
        title: 'Lease activated',
        detail: `${lease.residentName} · Unit ${lease.unitNumber}`,
      });
    }

    if (lease.status === 'draft') {
      items.push({
        id: `${lease.id}-draft`,
        at: `${lease.startDate}T12:00:00.000Z`,
        kind: 'draft',
        title: 'Draft lease created',
        detail: `${lease.residentName} · Unit ${lease.unitNumber}`,
      });
    }

    if (lease.status === 'terminated') {
      items.push({
        id: `${lease.id}-terminated`,
        at: lease.endDate
          ? `${lease.endDate}T12:00:00.000Z`
          : `${lease.startDate}T12:00:00.000Z`,
        kind: 'terminated',
        title: 'Lease terminated',
        detail: `${lease.residentName} · Unit ${lease.unitNumber}`,
      });
    }

    if (isRenewalDue(lease)) {
      items.push({
        id: `${lease.id}-renewal`,
        at: `${lease.endDate}T12:00:00.000Z`,
        kind: 'renewal',
        title: 'Renewal due soon',
        detail: `${lease.residentName} · Unit ${lease.unitNumber}`,
      });
    }
  }

  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 12);
}

export function buildLeaseActivityTrend(
  leases: LeaseDto[],
  days = 14,
): TenancyTrendPoint[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets: TenancyTrendPoint[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const iso = date.toISOString().slice(0, 10);
    buckets.push({
      date: iso,
      label: date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      count: 0,
    });
  }

  const bucketLookup = new Map(buckets.map((bucket) => [bucket.date, bucket]));

  for (const lease of leases) {
    const dates: string[] = [];

    if (lease.signedAt) {
      dates.push(new Date(lease.signedAt).toISOString().slice(0, 10));
    }
    if (lease.status === 'draft') {
      dates.push(lease.startDate);
    }
    if (lease.status === 'terminated' && lease.endDate) {
      dates.push(lease.endDate);
    }

    for (const date of dates) {
      const bucket = bucketLookup.get(date);
      if (bucket) {
        bucket.count += 1;
      }
    }
  }

  return buckets;
}

export function buildUpcomingRenewals(leases: LeaseDto[], limit = 6) {
  return leases
    .filter((lease) => isRenewalDue(lease))
    .sort((a, b) => {
      const aTime = a.endDate ? new Date(`${a.endDate}T00:00:00`).getTime() : 0;
      const bTime = b.endDate ? new Date(`${b.endDate}T00:00:00`).getTime() : 0;
      return aTime - bTime;
    })
    .slice(0, limit);
}

export function formatRelativeTime(value: string): string {
  const diffMs = Date.now() - new Date(value).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days <= 0) {
    return 'today';
  }
  if (days === 1) {
    return '1 day ago';
  }
  if (days < 30) {
    return `${days} days ago`;
  }

  const months = Math.floor(days / 30);
  return months === 1 ? '1 month ago' : `${months} months ago`;
}
