'use client';

import { useHrOverview } from '@saas/hooks';
import { Card, CardBody, ColorStatCard } from '@saas/ui';
import { Building2, UserCheck, Users, UsersRound } from 'lucide-react';
import Link from 'next/link';
import {
  HrEmployeeStatusDonutChart,
  HrHeadcountByDepartmentBarChart,
  HrLeaveByDepartmentBarChart,
} from '../../../components/hr/hr-dashboard-charts';
import { HrAddonGate } from '../../../components/hr/hr-addon-gate';

const quickLinks = [
  {
    title: 'Employees',
    description: 'Add and manage your workforce directory',
    href: '/dashboard/hr/employees',
  },
  {
    title: 'Departments',
    description: 'Organize teams and reporting structure',
    href: '/dashboard/hr/departments',
  },
  {
    title: 'Leave management',
    description: 'Leave requests, balances, and approvals',
    href: '/dashboard/leave',
    addon: true,
  },
  {
    title: 'Payroll',
    description: 'Salary, payslips, and compensation',
    href: '/dashboard/payroll',
    addon: true,
  },
];

export default function HrOverviewPage() {
  const { data: overview, isLoading } = useHrOverview(true);

  return (
    <HrAddonGate
      title="HR"
      description="Employee directory and organizational structure"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Total employees"
          value={isLoading ? '—' : String(overview?.totalEmployees ?? 0)}
          hint="All records"
          color="blue"
          icon={<Users className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Active employees"
          value={isLoading ? '—' : String(overview?.activeEmployees ?? 0)}
          hint="Currently active"
          color="emerald"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Departments"
          value={isLoading ? '—' : String(overview?.totalDepartments ?? 0)}
          hint="All departments"
          color="violet"
          icon={<Building2 className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Active departments"
          value={isLoading ? '—' : String(overview?.activeDepartments ?? 0)}
          hint="Currently in use"
          color="amber"
          icon={<UsersRound className="h-5 w-5" />}
        />
      </div>

      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardBody>
            <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
              Employees by status
            </h3>
            <p className="mb-4 text-sm text-slate-500">
              Distribution across active, inactive, terminated, and on leave
            </p>
            <HrEmployeeStatusDonutChart
              items={overview?.statusBreakdown ?? []}
            />
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardBody>
            <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
              Leave by department
            </h3>
            <p className="mb-4 text-sm text-slate-500">
              On-leave and active employees grouped by department
            </p>
            <HrLeaveByDepartmentBarChart
              items={overview?.leaveByDepartment ?? []}
            />
          </CardBody>
        </Card>
        <Card className="xl:col-span-3">
          <CardBody>
            <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
              Headcount by department
            </h3>
            <p className="mb-4 text-sm text-slate-500">
              Total employees assigned to each department
            </p>
            <HrHeadcountByDepartmentBarChart
              items={overview?.employeesByDepartment ?? []}
            />
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                {link.title}
              </h3>
              {link.addon ? (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Add-on
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {link.description}
            </p>
          </Link>
        ))}
      </div>
    </HrAddonGate>
  );
}
