'use client';

import { useLeaveOverview } from '@saas/hooks';
import { Card, CardBody, ColorStatCard } from '@saas/ui';
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  ClipboardList,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { LeaveAddonGate } from '../../../components/leave/leave-addon-gate';

const quickLinks = [
  {
    title: 'Applications',
    description: 'All leave requests across the organization',
    href: '/dashboard/leave/applications',
  },
  {
    title: 'My requests',
    description: 'Submit and track your own leave applications',
    href: '/dashboard/leave/my-requests',
  },
  {
    title: 'Approvals',
    description: 'Review and action pending leave requests',
    href: '/dashboard/leave/approvals',
  },
  {
    title: 'Balances',
    description: 'Allocated and remaining leave by employee',
    href: '/dashboard/leave/balances',
  },
  {
    title: 'Leave types',
    description: 'Configured leave categories and allowances',
    href: '/dashboard/leave/types',
  },
  {
    title: 'Calendar',
    description: 'Monthly view of scheduled leave',
    href: '/dashboard/leave/calendar',
  },
];

export default function LeaveManagementPage() {
  const { data: overview, isLoading } = useLeaveOverview(true);

  return (
    <LeaveAddonGate
      title="Leave management"
      description="Leave requests, balances, and approvals"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <ColorStatCard
          label="Pending"
          value={isLoading ? '—' : String(overview?.pendingCount ?? 0)}
          hint="Awaiting approval"
          color="amber"
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Approved"
          value={isLoading ? '—' : String(overview?.approvedCount ?? 0)}
          hint="All time"
          color="emerald"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Rejected"
          value={isLoading ? '—' : String(overview?.rejectedCount ?? 0)}
          hint="All time"
          color="rose"
          icon={<CalendarX className="h-5 w-5" />}
        />
        <ColorStatCard
          label="On leave today"
          value={isLoading ? '—' : String(overview?.onLeaveToday ?? 0)}
          hint="Approved and active"
          color="blue"
          icon={<Users className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Total applications"
          value={isLoading ? '—' : String(overview?.totalApplications ?? 0)}
          hint="All statuses"
          color="violet"
          icon={<ClipboardList className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {link.title}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {link.description}
            </p>
          </Link>
        ))}
      </div>

      <Card className="mt-6">
        <CardBody>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Use the sub-menu under HR → Leave management to navigate between
            applications, approvals, balances, types, and the team calendar.
          </p>
        </CardBody>
      </Card>
    </LeaveAddonGate>
  );
}
