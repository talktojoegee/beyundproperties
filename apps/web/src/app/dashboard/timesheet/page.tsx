'use client';

import { useTimesheetOverview } from '@saas/hooks';
import { Card, CardBody, ColorStatCard } from '@saas/ui';
import { CheckCircle2, ClipboardList, Clock3, Timer } from 'lucide-react';
import Link from 'next/link';
import { TimesheetAddonGate } from '../../../components/timesheet/timesheet-addon-gate';
import { formatMinutes } from '../../../components/timesheet/timesheet-utils';

const quickLinks = [
  {
    title: 'My timesheet',
    description: 'Clock in/out and submit your weekly hours',
    href: '/dashboard/timesheet/my',
  },
  {
    title: 'Time entries',
    description: 'Review punches and manual adjustments',
    href: '/dashboard/timesheet/entries',
  },
  {
    title: 'Approvals',
    description: 'Approve or return submitted weeks',
    href: '/dashboard/timesheet/approvals',
  },
  {
    title: 'Reports',
    description: 'Regular and overtime summaries for payroll',
    href: '/dashboard/timesheet/reports',
  },
];

export default function TimesheetDashboardPage() {
  const overview = useTimesheetOverview();
  const data = overview.data;

  return (
    <TimesheetAddonGate
      title="Timesheet"
      description="Capture time, submit weekly sheets, and approve overtime before payroll."
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ColorStatCard
            label="Clocked in now"
            value={String(data?.clockedInNow ?? 0)}
            icon={<Clock3 className="h-5 w-5" />}
            color="blue"
          />
          <ColorStatCard
            label="Pending approvals"
            value={String(data?.pendingApprovals ?? 0)}
            icon={<ClipboardList className="h-5 w-5" />}
            color="amber"
          />
          <ColorStatCard
            label="My week worked"
            value={formatMinutes(data?.currentPeriod?.totalWorkedMinutes ?? 0)}
            icon={<Timer className="h-5 w-5" />}
            color="emerald"
          />
          <ColorStatCard
            label="My week OT"
            value={formatMinutes(
              data?.currentPeriod?.totalOvertimeMinutes ?? 0,
            )}
            icon={<CheckCircle2 className="h-5 w-5" />}
            color="rose"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {quickLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="h-full transition hover:border-brand-300 dark:hover:border-brand-500/40">
                <CardBody>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {link.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {link.description}
                  </p>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </TimesheetAddonGate>
  );
}
