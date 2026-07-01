'use client';

import { Card, CardBody } from '@saas/ui';
import { BarChart3, FileSpreadsheet, Scale, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { AccountingAddonGate } from '../../../../components/accounting/accounting-addon-gate';

const reports = [
  {
    title: 'Trial balance',
    description: 'List all account balances and verify debits equal credits.',
    href: '/dashboard/accounting/reports/trial-balance',
    icon: Scale,
  },
  {
    title: 'General ledger',
    description: 'Detailed transaction history with running balances.',
    href: '/dashboard/accounting/reports/general-ledger',
    icon: FileSpreadsheet,
  },
  {
    title: 'Profit & loss',
    description: 'Revenue and expense summary for a date range.',
    href: '/dashboard/accounting/reports/profit-loss',
    icon: TrendingUp,
  },
  {
    title: 'Balance sheet',
    description: 'Assets, liabilities, and equity as of a date.',
    href: '/dashboard/accounting/reports/balance-sheet',
    icon: BarChart3,
  },
];

export default function AccountingReportsPage() {
  return (
    <AccountingAddonGate
      title="Reports"
      description="Financial statements and ledger reports"
    >
      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => (
          <Link key={report.href} href={report.href}>
            <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
              <CardBody>
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-brand-500/10 p-2 text-brand-600">
                    <report.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {report.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {report.description}
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>
    </AccountingAddonGate>
  );
}
