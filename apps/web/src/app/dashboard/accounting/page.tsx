'use client';

import {
  useAccountingOverview,
  useAccountingPendingPostingsSummary,
} from '@saas/hooks';
import {
  Badge,
  Card,
  CardBody,
  ColorStatCard,
  CurrencyDisplay,
} from '@saas/ui';
import {
  BookOpen,
  FileText,
  Landmark,
  Scale,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { AccountingAddonGate } from '../../../components/accounting/accounting-addon-gate';

const quickLinks = [
  {
    title: 'Pending postings',
    description: 'Post CRM invoices and payments not yet on the ledger',
    href: '/dashboard/accounting/postings',
  },
  {
    title: 'Accounting settings',
    description: 'Default GL accounts for invoices, payments, and expenses',
    href: '/dashboard/accounting/settings',
  },
  {
    title: 'Chart of accounts',
    description: 'Manage your GL accounts and balances',
    href: '/dashboard/accounting/accounts',
  },
  {
    title: 'New journal entry',
    description: 'Record a manual double-entry transaction',
    href: '/dashboard/accounting/journal/new',
  },
  {
    title: 'Trial balance',
    description: 'Verify debits equal credits',
    href: '/dashboard/accounting/reports/trial-balance',
  },
  {
    title: 'Bank reconciliation',
    description: 'Match bank activity to the ledger',
    href: '/dashboard/accounting/reconciliation',
  },
];

export default function AccountingOverviewPage() {
  const { data: overview, isLoading } = useAccountingOverview(true);
  const { data: pendingSummary } = useAccountingPendingPostingsSummary(true);

  return (
    <AccountingAddonGate
      title="Accounting"
      description="Financial overview, ledger, and reporting for your organization"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <ColorStatCard
          label="Total assets"
          value={
            overview ? <CurrencyDisplay amount={overview.totalAssets} /> : '—'
          }
          hint="Posted balances"
          color="blue"
          icon={<Landmark className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Net income"
          value={
            overview ? <CurrencyDisplay amount={overview.netIncome} /> : '—'
          }
          hint="Revenue minus expenses"
          color="emerald"
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Posted entries"
          value={overview?.postedEntries ?? (isLoading ? '…' : 0)}
          hint={`${overview?.draftEntries ?? 0} drafts`}
          color="violet"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Pending postings"
          value={pendingSummary?.totalCount ?? (isLoading ? '…' : 0)}
          hint={`${pendingSummary?.invoiceCount ?? 0} invoices · ${pendingSummary?.paymentCount ?? 0} payments`}
          color="amber"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Unmatched bank"
          value={overview?.unmatchedBankTransactions ?? (isLoading ? '…' : 0)}
          hint="Transactions to reconcile"
          color="amber"
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Balance snapshot
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-500">
                  Liabilities
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {overview ? (
                    <CurrencyDisplay amount={overview.totalLiabilities} />
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-500">
                  Equity
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {overview ? (
                    <CurrencyDisplay amount={overview.totalEquity} />
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-500">
                  Status
                </dt>
                <dd className="mt-1">
                  <Badge tone="green">Ledger active</Badge>
                </dd>
              </div>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Reports
              </h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link
                  href="/dashboard/accounting/reports/profit-loss"
                  className="text-brand-600 hover:text-brand-700"
                >
                  Profit & loss
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/accounting/reports/balance-sheet"
                  className="text-brand-600 hover:text-brand-700"
                >
                  Balance sheet
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/accounting/reports/general-ledger"
                  className="text-brand-600 hover:text-brand-700"
                >
                  General ledger
                </Link>
              </li>
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
              <CardBody>
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-brand-500/10 p-2 text-brand-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {link.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {link.description}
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
