'use client';

import {
  useTenantPortalHome,
  useTenantPortalLeases,
} from '../../lib/tenant-portal';
import { resolveApiAssetUrl } from '../../lib/property-utils';
import type {
  TenantPortalLeaseDto,
  TenantPortalPropertyImageDto,
} from '@saas/types';
import { cn, formatCurrency } from '@saas/ui';
import {
  Bath,
  BedDouble,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  MapPin,
  Ruler,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatLeaseDate } from '../properties/tenancy/tenancy-shared';

export function TenantPortalLeasePage() {
  const { data: home, isLoading: homeLoading } = useTenantPortalHome();
  const { data: leases, isLoading } = useTenantPortalLeases();

  if (homeLoading || isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-[28rem] animate-pulse rounded-[1.75rem] bg-white" />
        <div className="h-[28rem] animate-pulse rounded-[1.75rem] bg-white" />
      </div>
    );
  }

  const current = home?.lease;
  const history = (leases ?? []).filter((item) => item.id !== current?.id);

  if (!current) {
    return (
      <article className="desk-card rounded-[1.75rem] p-6 text-sm text-ink-soft">
        No current lease is assigned to your account.
      </article>
    );
  }

  const rent = Number(current.rentAmount);
  const monthly = rent > 0 ? rent / 12 : 0;
  const crumbs = [
    home?.workspace.name,
    current.propertyAddress?.split(',')[0],
    current.propertyName,
    `Unit ${current.unitNumber}`,
  ].filter(Boolean);
  const pills = [
    current.bedrooms != null ? `${current.bedrooms} bedrooms` : null,
    labelize(current.category),
    labelize(current.kind),
  ].filter((item): item is string => Boolean(item));
  const facts = [
    { icon: DoorOpen, label: 'Unit', value: current.unitNumber },
    {
      icon: Building2,
      label: 'Floor',
      value: current.floor?.toString() ?? '—',
    },
    {
      icon: BedDouble,
      label: 'Bedrooms',
      value: current.bedrooms?.toString() ?? '—',
    },
    { icon: Bath, label: 'Bathrooms', value: formatCount(current.bathrooms) },
    { icon: Ruler, label: 'Area', value: formatArea(current.areaSqft) },
    {
      icon: Calendar,
      label: 'Built',
      value: current.yearBuilt?.toString() ?? '—',
    },
    {
      icon: Calendar,
      label: 'Start date',
      value: formatLeaseDate(current.startDate),
    },
    {
      icon: Calendar,
      label: 'End date',
      value: formatLeaseDate(current.endDate),
    },
  ];

  return (
    <div className="min-w-0 space-y-8">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        {crumbs.map((crumb, index) => (
          <span
            key={`${crumb}-${index}`}
            className="inline-flex items-center gap-2"
          >
            {index > 0 ? <span aria-hidden="true">›</span> : null}
            <span
              className={
                index === crumbs.length - 1 ? 'font-medium text-ink' : ''
              }
            >
              {crumb}
            </span>
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/portal"
            className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
          >
            <ChevronLeft className="size-4" />
            Back
          </Link>
          <h2 className="mt-3 max-w-xl font-serif text-3xl tracking-tight text-ink md:text-4xl">
            {current.propertyName}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {pills.map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-black/10 bg-paper px-3 py-1 text-xs font-medium text-ink-soft"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-muted">Annual rent</p>
          <p className="text-3xl font-semibold tracking-tight text-ink">
            {formatCurrency(rent)}
          </p>
          {monthly > 0 ? (
            <p className="mt-1 text-sm text-muted">
              {formatCurrency(monthly)} per month
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(18rem,0.95fr)]">
        <LeaseGallery
          images={current.images}
          propertyId={current.propertyId}
          name={current.propertyName}
        />

        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-orange-soft px-4 py-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-orange">
              <ShieldCheck className="size-4" />
              {labelize(current.status)}
            </span>
            <span className="text-sm font-semibold text-ink">
              {monthly > 0
                ? `${formatCurrency(monthly)} per month`
                : formatCurrency(rent)}
            </span>
          </div>

          {current.description ? (
            <section>
              <h3 className="text-sm font-semibold text-ink">Description</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {current.description}
              </p>
            </section>
          ) : null}

          <section>
            <h3 className="text-sm font-semibold text-ink">Property data</h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-center gap-3 rounded-2xl bg-cream px-3 py-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-orange">
                    <fact.icon className="size-4" />
                  </span>
                  <span>
                    <dt className="text-[11px] text-muted">{fact.label}</dt>
                    <dd className="text-sm font-semibold text-ink">
                      {fact.value}
                    </dd>
                  </span>
                </div>
              ))}
            </dl>
            {current.propertyAddress ? (
              <p className="mt-3 inline-flex items-center gap-2 text-sm text-ink-soft">
                <MapPin className="size-4 text-orange" />
                {current.propertyAddress}
              </p>
            ) : null}
          </section>
        </div>
      </div>

      {current.amenities.length || current.features.length ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {current.amenities.length ? (
            <ChipGroup title="Amenities" items={current.amenities} />
          ) : null}
          {current.features.length ? (
            <ChipGroup title="Features" items={current.features} />
          ) : null}
        </section>
      ) : null}

      {history.length ? (
        <section>
          <h3 className="text-sm font-semibold text-ink">Previous leases</h3>
          <div className="mt-3 space-y-2">
            {history.map((lease) => (
              <HistoryRow key={lease.id} lease={lease} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function ChipGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <article className="rounded-[1.75rem] bg-paper px-5 py-4">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-full bg-cream px-3 py-1.5 text-sm text-ink"
          >
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}

function HistoryRow({ lease }: { lease: TenantPortalLeaseDto }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
      <div>
        <p className="text-sm font-medium text-ink">
          {lease.propertyName} · Unit {lease.unitNumber}
        </p>
        <p className="text-xs text-muted">
          {formatLeaseDate(lease.startDate)} – {formatLeaseDate(lease.endDate)}
        </p>
      </div>
      <span className="text-xs font-semibold text-orange">
        {labelize(lease.status)}
      </span>
    </div>
  );
}

function LeaseGallery({
  images,
  propertyId,
  name,
}: {
  images: TenantPortalPropertyImageDto[];
  propertyId: string;
  name: string;
}) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const current = images[index] ?? images[0];
  const thumbs = images.slice(0, 3);
  const extra = Math.max(0, count - thumbs.length);

  if (!current) {
    return (
      <div className="desk-brand-panel grid min-h-[24rem] place-items-center rounded-[1.75rem] p-6 text-center text-white">
        <p className="font-serif text-3xl">{name}</p>
      </div>
    );
  }

  function shift(delta: number) {
    if (count < 2) return;
    setIndex((value) => (value + delta + count) % count);
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-[1.75rem] bg-cream-deep">
        <GalleryPhoto
          key={current.id}
          image={current}
          propertyId={propertyId}
          alt={name}
          className="aspect-[4/5] w-full object-cover sm:aspect-[5/4]"
        />
        {count > 1 ? (
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => shift(-1)}
              className="grid size-8 place-items-center rounded-full bg-white/90 text-ink"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink">
              {index + 1}/{count}
            </span>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => shift(1)}
              className="grid size-8 place-items-center rounded-full bg-white/90 text-ink"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
      {thumbs.length > 1 ? (
        <div className="mt-3 flex gap-3">
          {thumbs.map((image, thumbIndex) => (
            <button
              key={image.id}
              type="button"
              aria-label={`Show photo ${thumbIndex + 1}`}
              onClick={() => setIndex(thumbIndex)}
              className={cn(
                'h-20 w-28 overflow-hidden rounded-2xl border-2',
                thumbIndex === index ? 'border-orange' : 'border-transparent',
              )}
            >
              <GalleryPhoto
                image={image}
                propertyId={propertyId}
                alt=""
                className="size-full object-cover"
              />
            </button>
          ))}
          {extra > 0 ? (
            <button
              type="button"
              onClick={() => setIndex(thumbs.length)}
              className="grid h-20 w-20 place-items-center rounded-2xl bg-cream text-sm font-semibold text-ink"
            >
              +{extra}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function GalleryPhoto({
  image,
  propertyId,
  alt,
  className,
}: {
  image: TenantPortalPropertyImageDto;
  propertyId: string;
  alt: string;
  className?: string;
}) {
  const remote = resolveApiAssetUrl(image.url);
  const local = `/photos/properties/${image.id}.jpg`;
  const legacy = `/photos/properties/${propertyId}.jpg`;
  const [src, setSrc] = useState(remote);
  const [step, setStep] = useState(0);

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        if (step === 0 && src !== local) {
          setStep(1);
          setSrc(local);
          return;
        }
        if (step < 2 && src !== legacy) {
          setStep(2);
          setSrc(legacy);
        }
      }}
    />
  );
}

function labelize(value: string | null | undefined) {
  if (!value) return null;
  return value
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatCount(value: string | null) {
  if (!value) return '—';
  const number = Number(value);
  if (Number.isNaN(number)) return value;
  return Number.isInteger(number) ? String(number) : String(number);
}

function formatArea(value: string | null) {
  if (!value) return '—';
  const number = Number(value);
  if (Number.isNaN(number)) return value;
  return `${Math.round(number).toLocaleString()} sq ft`;
}
