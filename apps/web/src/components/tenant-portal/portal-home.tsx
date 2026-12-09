'use client';

import {
  useTenantPortalHome,
  useTenantPortalPayments,
} from '../../lib/tenant-portal';
import { formatCurrency } from '@saas/ui';
import { Banknote, CalendarClock, Home, Wallet } from 'lucide-react';
import Link from 'next/link';
import { formatLeaseDate } from '../properties/tenancy/tenancy-shared';

function daysCopy(days: number | null) {
  if (days == null) return 'Open term';
  if (days < 0) return 'Ended';
  if (days === 0) return 'Ends today';
  return `${days} days`;
}

export function TenantPortalHome() {
  const { data, isLoading } = useTenantPortalHome();
  const leaseId = data?.lease?.id;
  const { data: payments } = useTenantPortalPayments(leaseId);

  if (isLoading || !data) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-[24px] bg-white"
          />
        ))}
      </div>
    );
  }

  const { lease, pendingRenewal, noticePeriodDays, renewalReminderDays } = data;
  const rent = Number(lease?.rentAmount ?? 0);
  const paid = Number(lease?.amountPaid ?? 0);
  const balance = Number(lease?.balanceDue ?? 0);
  const days = lease?.daysRemaining ?? null;
  const renewalWindow =
    days != null && days >= 0 && days <= renewalReminderDays;
  const today = new Date().toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    weekday: 'long',
  });

  const stats = [
    {
      label: 'Annual rent',
      value: formatCurrency(rent),
      icon: Home,
      wash: 'bg-orange-soft',
      ink: 'text-orange',
    },
    {
      label: 'Amount paid',
      value: formatCurrency(paid),
      icon: Wallet,
      wash: 'bg-cream-deep',
      ink: 'text-orange-deep',
    },
    {
      label: 'Balance due',
      value: formatCurrency(balance),
      icon: Banknote,
      wash: 'bg-gold/15',
      ink: 'text-gold',
    },
    {
      label: 'Days remaining',
      value: daysCopy(days),
      icon: CalendarClock,
      wash: 'bg-orange-soft',
      ink: 'text-orange-deep',
    },
  ];

  return (
    <div className="min-w-0 space-y-5">
      <section className="desk-card rounded-[1.75rem] p-5">
        <p className="text-sm font-semibold text-ink">Today&apos;s overview</p>
        <p className="mt-1 text-xs text-muted">{today}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="flex items-center gap-3 rounded-[22px] bg-cream p-4"
            >
              <span
                className={`grid size-11 place-items-center rounded-2xl ${stat.wash} ${stat.ink}`}
              >
                <stat.icon className="size-5" />
              </span>
              <span>
                <span className="block text-lg font-semibold tracking-tight text-ink">
                  {stat.value}
                </span>
                <span className="block text-xs text-muted">{stat.label}</span>
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_20rem]">
        <article className="desk-card rounded-[1.75rem] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">Rent position</p>
              <p className="mt-1 text-xs text-muted">
                Receipts posted against this tenancy
              </p>
            </div>
            <p className="text-sm font-semibold text-orange">
              {formatCurrency(paid)}
            </p>
          </div>
          <PaymentChart payments={payments ?? []} paid={paid} rent={rent} />
        </article>
        <article className="desk-card rounded-[1.75rem] p-5">
          <p className="text-sm font-semibold text-ink">Balance split</p>
          <BalanceRing paid={paid} balance={balance} />
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="desk-card rounded-[1.75rem] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Current tenancy</p>
            <Link
              href="/portal/lease"
              className="text-xs font-semibold text-orange"
            >
              See lease
            </Link>
          </div>
          {lease ? (
            <div className="mt-4">
              <p className="text-lg font-semibold text-ink">
                {lease.propertyName}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {lease.buildingName} · Unit {lease.unitNumber}
                {lease.propertyAddress ? ` · ${lease.propertyAddress}` : ''}
              </p>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-cream px-4 py-3">
                  <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                    Term
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {formatLeaseDate(lease.startDate)} –{' '}
                    {formatLeaseDate(lease.endDate)}
                  </dd>
                </div>
                <div className="rounded-2xl bg-cream px-4 py-3">
                  <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                    Status
                  </dt>
                  <dd className="mt-1 text-sm font-medium capitalize text-ink">
                    {lease.status.replaceAll('_', ' ')}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="mt-4 text-sm text-ink-soft">
              No active tenancy is on file yet. Your property manager still
              needs to activate the lease.
            </p>
          )}
        </article>

        <article className="desk-card rounded-[1.75rem] p-5">
          <p className="text-sm font-semibold text-ink">Next step</p>
          <p className="mt-3 text-base font-semibold text-ink">
            {pendingRenewal
              ? 'Renewal request is with your manager'
              : balance > 0.009
                ? `Outstanding balance ${formatCurrency(balance)}`
                : renewalWindow
                  ? 'Your lease is approaching expiry'
                  : 'You are up to date'}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {pendingRenewal
              ? `You asked for ${pendingRenewal.requestedTermMonths} more months. Your property manager reviews the request.`
              : balance > 0.009
                ? 'Pay by the method your manager agreed. Receipts appear under Payments after they post them.'
                : renewalWindow
                  ? `Notice period is ${noticePeriodDays} days. Your property manager arranges the next term.`
                  : 'Rent for this term is recorded and nothing is waiting on you.'}
          </p>
          <Link
            href={
              balance > 0.009 && !pendingRenewal
                ? '/portal/payments'
                : '/portal/lease'
            }
            className="mt-5 inline-flex h-11 items-center rounded-full bg-orange px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(192,0,0,0.65)]"
          >
            {balance > 0.009 && !pendingRenewal
              ? 'View payments'
              : 'View lease'}
          </Link>
        </article>
      </section>
    </div>
  );
}

function PaymentChart({
  payments,
  paid,
  rent,
}: {
  payments: Array<{ paidAt: string; amount: string }>;
  paid: number;
  rent: number;
}) {
  const points = cumulativeByMonth(payments);
  if (points.length < 2) {
    const share = rent > 0 ? Math.min(100, Math.round((paid / rent) * 100)) : 0;
    return (
      <div className="mt-8">
        <div className="h-3 overflow-hidden rounded-full bg-cream-deep">
          <div
            className="h-full rounded-full bg-orange"
            style={{ width: `${share}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-muted">
          {share}% of annual rent is recorded as paid.
        </p>
      </div>
    );
  }

  const width = 560;
  const height = 180;
  const max = Math.max(...points.map((point) => point.value), 1);
  const step = width / (points.length - 1);
  const coords = points.map((point, index) => {
    const x = index * step;
    const y = height - 16 - (point.value / max) * (height - 36);
    return { x, y, label: point.label };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `0,${height} ${line} ${width},${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="mt-4 h-44 w-full"
      role="img"
    >
      <polygon points={area} fill="rgba(192,0,0,0.08)" />
      <polyline
        points={line}
        fill="none"
        stroke="#c00000"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {coords.map((point) => (
        <circle
          key={point.label}
          cx={point.x}
          cy={point.y}
          r="4"
          fill="#c00000"
        />
      ))}
    </svg>
  );
}

function cumulativeByMonth(
  payments: Array<{ paidAt: string; amount: string }>,
) {
  const buckets = new Map<string, number>();
  for (const payment of payments) {
    const date = new Date(payment.paidAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    buckets.set(key, (buckets.get(key) ?? 0) + Number(payment.amount));
  }
  const keys = [...buckets.keys()].sort();
  let running = 0;
  return keys.map((key) => {
    running += buckets.get(key) ?? 0;
    const [year, month] = key.split('-');
    const label = new Date(
      Number(year),
      Number(month) - 1,
      1,
    ).toLocaleDateString(undefined, { month: 'short' });
    return { label, value: running };
  });
}

function BalanceRing({ paid, balance }: { paid: number; balance: number }) {
  const total = paid + balance;
  const paidShare = total > 0 ? paid / total : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * paidShare;

  return (
    <div className="mt-4 flex items-center gap-5">
      <svg viewBox="0 0 140 140" className="size-32" role="img">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#f4ece7"
          strokeWidth="14"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#c00000"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform="rotate(-90 70 70)"
        />
        <text
          x="70"
          y="74"
          textAnchor="middle"
          className="fill-ink text-[14px] font-semibold"
        >
          {Math.round(paidShare * 100)}%
        </text>
      </svg>
      <ul className="space-y-3 text-sm">
        <li className="flex items-center gap-2 text-ink-soft">
          <span className="size-2.5 rounded-full bg-[#c00000]" />
          Paid {formatCurrency(paid)}
        </li>
        <li className="flex items-center gap-2 text-ink-soft">
          <span className="size-2.5 rounded-full bg-gold" />
          Due {formatCurrency(balance)}
        </li>
      </ul>
    </div>
  );
}
