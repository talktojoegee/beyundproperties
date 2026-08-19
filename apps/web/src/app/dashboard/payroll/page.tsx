'use client';

import {
  usePayrollOverview,
  usePayrollRuns,
} from '@saas/hooks';
import { ColorStatCard, Card, CardBody } from '@saas/ui';
import { Banknote, Calculator, FileText, Users } from 'lucide-react';
import Link from 'next/link';
import { PayrollAddonGate } from '../../../components/payroll/payroll-addon-gate';

const quickLinks = [
  {
    title: 'Payroll Runs',
    description: 'Create and process monthly payroll batches',
    href: '/dashboard/payroll/runs',
  },
  {
    title: 'Salary Structures',
    description: 'Employee compensation with allowances and deductions',
    href: '/dashboard/payroll/salary-structures',
  },
  {
    title: 'Settings',
    description: 'Tax method, statutory toggles, and GL accounts',
    href: '/dashboard/payroll/settings',
  },
  {
    title: 'Tax Bands',
    description: 'Configure progressive PAYE thresholds',
    href: '/dashboard/payroll/tax-bands',
  },
];

export default function PayrollDashboardPage() {
  const { data: overview, isLoading } = usePayrollOverview(true);
  const { data: runs } = usePayrollRuns({ page: 1, limit: 5 }, true);

  return (
    <PayrollAddonGate
      title="Payroll"
      description="Nigeria-compliant PAYE processing under the Tax Act 2025 (NTA 2026)"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Active employees"
          value={isLoading ? '—' : String(overview?.activeEmployees ?? 0)}
          hint="Eligible for payroll"
          color="blue"
          icon={<Users className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Pending runs"
          value={isLoading ? '—' : String(overview?.pendingRuns ?? 0)}
          hint="Draft or processed"
          color="amber"
          icon={<Calculator className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Paid this month"
          value={
            isLoading ? '—' : String(overview?.paidThisMonth.count ?? 0)
          }
          hint="Payslips marked paid"
          color="emerald"
          icon={<FileText className="h-5 w-5" />}
        />
        <ColorStatCard
          label="PAYE this month"
          value={
            isLoading
              ? '—'
              : `₦${(overview?.paidThisMonth.paye ?? 0).toLocaleString()}`
          }
          hint="Total tax remitted"
          color="violet"
          icon={<Banknote className="h-5 w-5" />}
        />
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
              <CardBody>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {link.title}
                </h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {link.description}
                </p>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardBody>
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">
            Recent pay runs
          </h3>
          {runs?.data.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                    <th className="py-2 pr-4">Period</th>
                    <th className="py-2 pr-4">Pay date</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Employees</th>
                    <th className="py-2">Net pay</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.data.map((run) => (
                    <tr
                      key={run.id}
                      className="border-b border-slate-100 dark:border-slate-800"
                    >
                      <td className="py-3 pr-4">
                        <Link
                          href={`/dashboard/payroll/runs/${run.id}`}
                          className="font-medium text-brand-600 hover:text-brand-700"
                        >
                          {run.periodStart} – {run.periodEnd}
                        </Link>
                      </td>
                      <td className="py-3 pr-4">{run.payDate}</td>
                      <td className="py-3 pr-4 capitalize">{run.status}</td>
                      <td className="py-3 pr-4">{run.employeeCount}</td>
                      <td className="py-3">
                        ₦{run.totalNet.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No pay runs yet.{' '}
              <Link
                href="/dashboard/payroll/runs"
                className="font-medium text-brand-600"
              >
                Create your first run
              </Link>
              .
            </p>
          )}
        </CardBody>
      </Card>
    </PayrollAddonGate>
  );
}
