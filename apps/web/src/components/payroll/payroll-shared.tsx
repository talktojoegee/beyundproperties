'use client';

import { Badge, Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import {
  BarChart3,
  Calculator,
  CreditCard,
  FileText,
  ShieldCheck,
  Wallet,
} from 'lucide-react';

const NAV_CARDS = [
  {
    href: '/dashboard/payroll/tax-bands',
    label: 'Tax Bands',
    icon: BarChart3,
    border: 'border-t-blue-500',
    iconClass: 'text-blue-500',
  },
  {
    href: '/dashboard/payroll/tax-reliefs',
    label: 'Tax Reliefs',
    icon: ShieldCheck,
    border: 'border-t-emerald-500',
    iconClass: 'text-emerald-500',
  },
  {
    href: '/dashboard/payroll/deductions',
    label: 'Statutory Deductions',
    icon: FileText,
    border: 'border-t-amber-500',
    iconClass: 'text-amber-500',
  },
  {
    href: '/dashboard/payroll/salary-structures',
    label: 'Salary Structures',
    icon: Wallet,
    border: 'border-t-cyan-500',
    iconClass: 'text-cyan-500',
  },
  {
    href: '/dashboard/payroll/runs',
    label: 'Payroll Runs',
    icon: CreditCard,
    border: 'border-t-pink-500',
    iconClass: 'text-pink-500',
  },
] as const;

export function PayrollSettingsNavCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {NAV_CARDS.map((item) => (
        <Link key={item.href} href={item.href}>
          <Card className={`h-full border-t-4 ${item.border} transition hover:shadow-md`}>
            <CardBody className="flex flex-col items-center gap-3 py-8 text-center">
              <item.icon className={`h-8 w-8 ${item.iconClass}`} />
              <span className="font-medium text-slate-800 dark:text-slate-100">
                {item.label}
              </span>
            </CardBody>
          </Card>
        </Link>
      ))}
    </div>
  );
}

export function PayrollRunStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'paid' || status === 'approved'
      ? 'green'
      : status === 'processed'
        ? 'blue'
        : status === 'cancelled'
          ? 'red'
          : 'gray';
  const label =
    status === 'paid'
      ? 'Completed'
      : status.charAt(0).toUpperCase() + status.slice(1);

  return <Badge tone={tone}>{label}</Badge>;
}

export function TaxSimulatorCard({
  basic,
  allowances,
  onBasicChange,
  onAllowancesChange,
  onCalculate,
  isPending,
  result,
}: {
  basic: string;
  allowances: string;
  onBasicChange: (value: string) => void;
  onAllowancesChange: (value: string) => void;
  onCalculate: () => void;
  isPending: boolean;
  result: {
    monthlyPaye: number;
    monthlyNetPay: number;
    monthlyGross: number;
  } | null;
}) {
  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-brand-600" />
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            Tax Simulator
          </h3>
        </div>
        <p className="text-sm text-slate-500">
          Estimate PAYE for any salary before running payroll.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Basic (₦/month)
            </label>
            <input
              type="number"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              placeholder="200000"
              value={basic}
              onChange={(event) => onBasicChange(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Allowances (₦/month)
            </label>
            <input
              type="number"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              placeholder="100000"
              value={allowances}
              onChange={(event) => onAllowancesChange(event.target.value)}
            />
          </div>
        </div>
        <button
          type="button"
          className="w-full rounded-md bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          disabled={isPending}
          onClick={onCalculate}
        >
          {isPending ? 'Calculating…' : 'Calculate Tax'}
        </button>
        {result ? (
          <div className="rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800/60">
            <p>
              Gross: <strong>₦{result.monthlyGross.toLocaleString()}</strong>
            </p>
            <p className="text-rose-600">
              PAYE: <strong>₦{result.monthlyPaye.toLocaleString()}</strong>
            </p>
            <p className="text-emerald-600">
              Net: <strong>₦{result.monthlyNetPay.toLocaleString()}</strong>
            </p>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
