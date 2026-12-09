'use client';

import {
  useTenantPortalHome,
  useTenantPortalPayments,
} from '../../lib/tenant-portal';
import { cn, formatCurrency } from '@saas/ui';
import { PortalTenancyCalendar } from './portal-calendar';
import { PortalProfileDetails } from './portal-profile-details';
import { resolveApiAssetUrl } from '../../lib/property-utils';
import type { LeasePaymentDto, TenantPortalLeaseDto } from '@saas/types';
import { Banknote, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { ReactNode, useMemo, useState } from 'react';

export function TenantPortalProfilePage() {
  const { data: home, isLoading } = useTenantPortalHome();
  const { data: payments } = useTenantPortalPayments(home?.lease?.id);

  const resident = home?.resident;
  const lease = home?.lease ?? null;

  if (isLoading || !home || !resident) {
    return (
      <div className="grid gap-4 xl:grid-cols-[17.5rem_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <div className="h-72 animate-pulse rounded-[1.75rem] bg-white" />
          <div className="h-80 animate-pulse rounded-[1.75rem] bg-white" />
        </div>
        <div className="grid min-w-0 gap-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-[1.5rem] bg-white"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-[1.75rem] bg-white" />
        </div>
      </div>
    );
  }

  const name = [resident.firstName, resident.middleName, resident.lastName]
    .filter(Boolean)
    .join(' ');
  const initials =
    `${resident.firstName[0] ?? ''}${resident.lastName[0] ?? ''}`.toUpperCase();
  const rent = Number(lease?.rentAmount ?? 0);
  const paid = Number(lease?.amountPaid ?? 0);
  const balance = Number(lease?.balanceDue ?? 0);
  const paidPct = rent > 0 ? Math.min(100, Math.round((paid / rent) * 100)) : 0;
  const duePct =
    rent > 0 ? Math.min(100, Math.round((balance / rent) * 100)) : 0;
  const elapsedPct = termElapsed(lease);
  const days = lease?.daysRemaining ?? null;

  const stats = [
    {
      label: 'Annual rent',
      value: formatCurrency(rent),
      hint: 'This tenancy',
      chip: elapsedPct == null ? '—' : `${elapsedPct}%`,
    },
    {
      label: 'Amount paid',
      value: formatCurrency(paid),
      hint: 'Receipts posted',
      chip: `${paidPct}%`,
    },
    {
      label: 'Balance due',
      value: formatCurrency(balance),
      hint: 'Still to record',
      chip: `${duePct}%`,
    },
    {
      label: 'Days remaining',
      value: days == null ? 'Open' : String(days),
      hint: 'Until the lease ends',
      chip: elapsedPct == null ? '—' : `${Math.max(0, 100 - elapsedPct)}%`,
    },
  ];

  return (
    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[17.5rem_minmax(0,1fr)]">
      <div className="grid min-w-0 gap-4">
        <PropertyPortrait
          imageUrl={lease?.propertyImageUrl}
          propertyId={lease?.propertyId}
          initials={initials}
          label={lease?.propertyName ?? name}
        >
          <p className="font-serif text-[1.7rem] leading-tight">{name}</p>
          <p className="mt-1 text-sm text-white/80">
            {lease
              ? `Unit ${lease.unitNumber} · ${lease.propertyName}`
              : resident.portalCode}
          </p>
          <p className="text-xs text-white/75">
            {balance > 0.009
              ? `${formatCurrency(balance)} still outstanding`
              : 'Rent for this term is recorded in full'}
          </p>
          <div className="mt-4 flex gap-2">
            <RoundLink href="/portal/lease" label="Lease">
              <KeyRound className="size-4" />
            </RoundLink>
            <RoundLink href="/portal/payments" label="Payments">
              <Banknote className="size-4" />
            </RoundLink>
          </div>
        </PropertyPortrait>

        <PortalProfileDetails
          resident={resident}
          since={
            lease
              ? parseDay(lease.startDate).toLocaleDateString(undefined, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : null
          }
        />
      </div>

      <div className="grid min-w-0 gap-4">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="desk-card rounded-[1.5rem] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-muted">{stat.label}</p>
                <span className="rounded-full bg-orange-soft px-2 py-0.5 text-[11px] font-semibold text-orange">
                  {stat.chip}
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-ink">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted">{stat.hint}</p>
            </article>
          ))}
        </section>

        <section className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.45fr)_16.5rem]">
          <article className="desk-card rounded-[1.75rem] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink">Rent recorded</p>
                <p className="mt-0.5 text-xs text-muted">This tenancy</p>
              </div>
              <p className="text-sm font-semibold text-orange">
                {formatCurrency(paid)}
              </p>
            </div>
            <RentTrend
              payments={payments ?? []}
              lease={lease}
              paid={paid}
              rent={rent}
            />
          </article>
          <article className="desk-card rounded-[1.75rem] p-5">
            <p className="text-sm font-semibold text-ink">Rent goal</p>
            <p className="mt-0.5 text-xs text-muted">
              Target {formatCurrency(rent)}
            </p>
            <p className="mt-4 text-4xl font-semibold tracking-tight text-ink">
              {paidPct}%
            </p>
            <Barcode share={paidPct} />
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {rent <= 0
                ? 'No rent amount is on this tenancy yet.'
                : balance > 0.009
                  ? `${formatCurrency(balance)} still to record. Every posted receipt counts.`
                  : 'Rent for this term is fully recorded.'}
            </p>
          </article>
        </section>

        <PortalTenancyCalendar />
      </div>
    </div>
  );
}

function PropertyPortrait({
  imageUrl,
  propertyId,
  initials,
  label,
  children,
}: {
  imageUrl?: string | null;
  propertyId?: string | null;
  initials: string;
  label: string;
  children: ReactNode;
}) {
  const remote = imageUrl ? resolveApiAssetUrl(imageUrl) : null;
  const local = propertyId ? `/photos/properties/${propertyId}.jpg` : null;
  const [src, setSrc] = useState<string | null>(remote ?? local);
  const [usingLocal, setUsingLocal] = useState(!remote && Boolean(local));
  const [shown, setShown] = useState(false);

  return (
    <article className="relative min-h-[18rem] rounded-[1.75rem] text-white">
      <div className="desk-brand-panel absolute inset-0 rounded-[1.75rem]" />
      {src ? (
        <img
          src={src}
          alt=""
          className={cn(
            'absolute inset-0 size-full rounded-[1.75rem] object-cover transition-opacity',
            shown ? 'opacity-100' : 'opacity-0',
          )}
          onLoad={() => setShown(true)}
          onError={() => {
            if (!usingLocal && local && src !== local) {
              setUsingLocal(true);
              setShown(false);
              setSrc(local);
              return;
            }
            setSrc(null);
            setShown(false);
          }}
        />
      ) : null}
      {shown ? (
        <div className="absolute inset-0 rounded-[1.75rem] bg-gradient-to-t from-black/80 via-black/35 to-black/20" />
      ) : null}
      <div
        className={cn(
          'relative flex min-h-[18rem] flex-col p-5',
          shown ? 'justify-end' : 'justify-between',
        )}
      >
        {shown ? (
          <span className="sr-only">{label}</span>
        ) : (
          <p className="font-serif text-5xl leading-none tracking-tight">
            {initials}
          </p>
        )}
        <div>{children}</div>
      </div>
    </article>
  );
}

function IconTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-20 -translate-x-1/2 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}

function RoundLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <IconTip label={label}>
      <Link
        href={href}
        aria-label={label}
        className="grid size-9 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white hover:text-orange"
      >
        {children}
      </Link>
    </IconTip>
  );
}

function RentTrend({
  payments,
  lease,
  paid,
  rent,
}: {
  payments: LeasePaymentDto[];
  lease: TenantPortalLeaseDto | null;
  paid: number;
  rent: number;
}) {
  const points = useMemo(() => monthSeries(payments, lease), [lease, payments]);
  if (!lease || points.length < 2) {
    return (
      <p className="mt-8 text-sm text-muted">
        Receipts will draw here once a lease and a payment are on file.
      </p>
    );
  }

  const width = 640;
  const height = 210;
  const max = Math.max(...points.map((point) => point.value), 1);
  const step = (width - 16) / (points.length - 1);
  const coords = points.map((point, index) => {
    const x = 8 + index * step;
    const y = 28 + (1 - point.value / max) * 140;
    return { ...point, x, y };
  });
  const line = coords.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `8,176 ${line} ${coords[coords.length - 1]?.x ?? width},176`;
  const tip =
    [...coords].reverse().find((point) => point.added > 0) ??
    coords[coords.length - 1];
  const tipShare =
    rent > 0 ? Math.min(100, Math.round((tip.value / rent) * 100)) : 0;

  return (
    <div className="relative mt-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-52 w-full"
        role="img"
        aria-label="Rent recorded across the tenancy"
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
          <g key={point.key}>
            <circle
              cx={point.x}
              cy={point.y}
              r={point.added > 0 ? 4.5 : 0}
              fill="#c00000"
            />
            <text
              x={point.x}
              y={198}
              textAnchor="middle"
              fill="#78716c"
              fontSize="11"
            >
              {point.label}
            </text>
          </g>
        ))}
      </svg>
      {tip ? (
        <div
          className="pointer-events-none absolute w-36 -translate-x-1/2 rounded-2xl border border-white bg-paper px-3 py-2 shadow-[0_12px_30px_-18px_rgba(90,24,28,0.45)]"
          style={{
            left: `${(tip.x / width) * 100}%`,
            top: `${Math.max(0, (tip.y / height) * 100 - 28)}%`,
          }}
        >
          <p className="text-[11px] text-muted">{tip.fullLabel}</p>
          <p className="text-sm font-semibold text-ink">
            {formatCurrency(tip.value)}
          </p>
          <p className="text-[11px] font-semibold text-orange">
            {tip.added > 0
              ? `${formatCurrency(tip.added)} posted`
              : `${tipShare}% recorded`}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Barcode({ share }: { share: number }) {
  const total = 36;
  const filled = Math.round((Math.min(100, Math.max(0, share)) / 100) * total);
  return (
    <div className="mt-4 flex h-16 items-end gap-[3px]" aria-hidden="true">
      {Array.from({ length: total }).map((_, index) => (
        <span
          key={index}
          className={cn(
            'w-full rounded-full',
            index < filled ? 'bg-orange' : 'bg-cream-deep',
          )}
          style={{ height: `${30 + Math.abs(Math.sin(index * 0.85)) * 70}%` }}
        />
      ))}
    </div>
  );
}

function monthSeries(
  payments: LeasePaymentDto[],
  lease: TenantPortalLeaseDto | null,
) {
  const start = lease?.startDate ? parseDay(lease.startDate) : new Date();
  const buckets = new Map<string, number>();
  for (const payment of payments) {
    const date = new Date(payment.paidAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    buckets.set(key, (buckets.get(key) ?? 0) + Number(payment.amount));
  }
  let running = 0;
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const added = buckets.get(key) ?? 0;
    running += added;
    return {
      key,
      label: date.toLocaleDateString(undefined, { month: 'narrow' }),
      fullLabel: date.toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      }),
      value: running,
      added,
    };
  });
}

function termElapsed(lease: TenantPortalLeaseDto | null) {
  if (!lease?.endDate) return null;
  const start = parseDay(lease.startDate).getTime();
  const end = parseDay(lease.endDate).getTime();
  if (end <= start) return null;
  const now = new Date().getTime();
  return Math.min(
    100,
    Math.max(0, Math.round(((now - start) / (end - start)) * 100)),
  );
}

function parseDay(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? new Date(value) : date;
}
