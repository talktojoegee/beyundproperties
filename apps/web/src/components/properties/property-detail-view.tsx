'use client';

import {
  usePropertyCategoryOptionsAll,
  usePropertyKindOptionsAll,
} from '@saas/hooks';
import type { PropertyDetailDto, PropertyStatusOptionDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  cn,
  CurrencyDisplay,
  EmptyRow,
  Table,
  Td,
  Th,
} from '@saas/ui';
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ImageIcon,
  Info,
  MapPin,
  Pencil,
  Plus,
  Star,
  Tag,
} from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { PropertyBuildingsPanel } from './property-buildings-panel';
import { PropertyImageCarousel } from './property-image-carousel';
import { PropertyDetailListingsPanel } from './property-detail-listings-panel';
import {
  PropertyDetailOwnershipPanel,
  PropertyDetailSaleAgentsPanel,
} from './property-detail-sidebar-panels';
import { PROPERTY_COUNTRY_OPTIONS } from '../../lib/property-constants';
import {
  getStatusBadgeTone,
  getStatusLabel,
  sanitizePropertyHtml,
} from '../../lib/property-utils';

function DetailField({
  label,
  value,
  className,
  valueClassName,
  compact = false,
}: {
  label: string;
  value: ReactNode;
  className?: string;
  valueClassName?: string;
  compact?: boolean;
}) {
  return (
    <div className={className}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <div
        className={cn(
          'text-sm text-slate-800 dark:text-slate-100',
          compact ? 'mt-0.5 font-medium' : 'mt-1 font-medium',
          valueClassName,
        )}
      >
        {value}
      </div>
    </div>
  );
}

function MetaChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/60 bg-white/60 px-2.5 py-1 text-xs font-medium text-slate-700 backdrop-blur-sm dark:border-white/10 dark:bg-white/10 dark:text-slate-200">
      {children}
    </span>
  );
}

function getLookupLabel(
  slug: string | null,
  options: Array<{ slug: string; label: string }> | undefined,
): string {
  if (!slug) {
    return '—';
  }
  return options?.find((option) => option.slug === slug)?.label ?? slug;
}

function getCountryLabel(country: string): string {
  return (
    PROPERTY_COUNTRY_OPTIONS.find((option) => option.value === country)
      ?.label ?? country
  );
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatRelativeTime(value: string): string {
  const diffMs = Date.now() - new Date(value).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days <= 0) {
    return 'today';
  }
  if (days === 1) {
    return '1 day ago';
  }
  if (days < 30) {
    return `${days} days ago`;
  }

  const months = Math.floor(days / 30);
  return months === 1 ? '1 month ago' : `${months} months ago`;
}

function getStatusActionClass(slug: string): string {
  const styles: Record<string, string> = {
    under_transaction:
      'bg-gradient-to-br from-cyan-500 to-cyan-600 shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/45 text-white',
    sold: 'bg-gradient-to-br from-violet-500 to-violet-700 shadow-lg shadow-violet-500/30 hover:shadow-violet-500/45 text-white',
    rented:
      'bg-gradient-to-br from-slate-700 to-slate-900 shadow-lg shadow-slate-900/30 hover:shadow-slate-900/45 text-white',
    published:
      'bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/45 text-white',
    active:
      'bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/45 text-white',
    closed:
      'bg-gradient-to-br from-amber-400 to-amber-500 shadow-lg shadow-amber-500/30 hover:shadow-amber-500/45 text-white',
  };

  return (
    styles[slug] ??
    'bg-gradient-to-br from-brand-500 to-brand-700 shadow-lg shadow-brand-600/30 hover:shadow-brand-600/45 text-white'
  );
}

function SectionTitle({
  icon: Icon,
  title,
}: {
  icon: typeof Info;
  title: string;
}) {
  return (
    <span className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-brand-600" />
      {title}
    </span>
  );
}

export function PropertyDetailView({
  property,
  statuses,
  statusUpdating,
  onStatusChange,
}: {
  property: PropertyDetailDto;
  statuses?: PropertyStatusOptionDto[];
  statusUpdating?: boolean;
  onStatusChange: (slug: string) => void;
}) {
  const { data: kindOptions } = usePropertyKindOptionsAll();
  const { data: categoryOptions } = usePropertyCategoryOptionsAll();
  const statusMeta = statuses?.find(
    (status) => status.slug === property.status,
  );
  const transitionStatuses =
    statuses?.filter((status) => status.slug !== property.status) ?? [];

  const addressLine = [property.addressLine1, property.addressLine2]
    .filter(Boolean)
    .join(', ');

  const activityItems = [
    ...(property.updatedAt &&
    new Date(property.updatedAt).getTime() -
      new Date(property.createdAt).getTime() >
      60_000
      ? [
          {
            id: 'updated',
            icon: Pencil,
            tone: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40',
            title: `Updated Property: ${property.name}`,
            at: property.updatedAt,
          },
        ]
      : []),
    {
      id: 'created',
      icon: Plus,
      tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40',
      title: `Created Property: ${property.name}`,
      at: property.createdAt,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 text-sm text-slate-500"
          >
            <Link
              href="/dashboard/properties/listing"
              className="cursor-pointer hover:text-brand-600"
            >
              Properties
            </Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-slate-700 dark:text-slate-300">View</span>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-100">
            {property.name}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href={`/dashboard/properties/${property.id}/edit`}>
            <Button
              size="sm"
              className="cursor-pointer border-0 bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-lg shadow-amber-500/30 hover:from-amber-400 hover:to-amber-600 hover:shadow-amber-500/45"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          </Link>
          <Link href="/dashboard/properties/listing">
            <Button variant="outline" size="sm" className="cursor-pointer">
              Back
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title={<SectionTitle icon={Info} title="Basic Information" />}
            />
            <CardBody className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {property.propertyCode && (
                  <MetaChip>{property.propertyCode}</MetaChip>
                )}
                {property.kind ? (
                  <MetaChip>
                    {getLookupLabel(property.kind, kindOptions)}
                  </MetaChip>
                ) : null}
                {property.category ? (
                  <MetaChip>
                    {getLookupLabel(property.category, categoryOptions)}
                  </MetaChip>
                ) : null}
                <Badge tone={getStatusBadgeTone(statusMeta?.color)}>
                  {getStatusLabel(property.status, statuses)}
                </Badge>
              </div>

              <DetailField
                label="Estate / Community"
                value={
                  property.estateId && property.estateName ? (
                    <Link
                      href={`/dashboard/properties/estates/${property.estateId}`}
                      className="text-brand-600 hover:underline"
                    >
                      {property.estateName}
                    </Link>
                  ) : (
                    '—'
                  )
                }
              />

              <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2.5 dark:border-white/10 dark:bg-white/5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  SEO URL
                </p>
                <p className="mt-0.5 truncate font-mono text-sm text-brand-700 dark:text-brand-300">
                  /properties/{property.slug}
                </p>
              </div>

              {property.description ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Description
                  </p>
                  <div
                    className="rich-text-content mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 [&_a]:text-brand-600 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
                    dangerouslySetInnerHTML={{
                      __html: sanitizePropertyHtml(property.description),
                    }}
                  />
                </div>
              ) : null}

              <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-white/10">
                <span>
                  Created{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {formatDateTime(property.createdAt)}
                  </span>
                </span>
                <span>
                  Updated{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {formatDateTime(property.updatedAt)}
                  </span>
                </span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={<SectionTitle icon={MapPin} title="Location" />}
            />
            <CardBody>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <DetailField
                  label="Address"
                  value={addressLine || '—'}
                  className="sm:col-span-2 lg:col-span-4"
                />
                <DetailField
                  label="City"
                  value={property.city ?? '—'}
                  compact
                />
                <DetailField
                  label="State"
                  value={property.state ?? '—'}
                  compact
                />
                <DetailField
                  label="Country"
                  value={getCountryLabel(property.country)}
                  compact
                />
                <DetailField
                  label="Zip Code"
                  value={property.postalCode ?? '—'}
                  compact
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={<SectionTitle icon={Tag} title="Property Details" />}
            />
            <CardBody>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <DetailField
                  label="Listing Price (₦)"
                  value={
                    property.listingPrice ? (
                      <CurrencyDisplay
                        amount={property.listingPrice}
                        currency="NGN"
                        className="text-base font-semibold text-emerald-600"
                      />
                    ) : (
                      '—'
                    )
                  }
                />
                <DetailField
                  label="Rental Price (₦/month)"
                  value={
                    property.rentalPrice ? (
                      <CurrencyDisplay
                        amount={property.rentalPrice}
                        currency="NGN"
                        className="text-base font-semibold"
                      />
                    ) : (
                      '—'
                    )
                  }
                />
                <DetailField
                  label="Bedrooms"
                  value={property.bedrooms ?? '—'}
                  compact
                />
                <DetailField
                  label="Bathrooms"
                  value={property.bathrooms ?? '—'}
                  compact
                />
                <DetailField
                  label="Area (sqft)"
                  value={property.areaSqft ?? '—'}
                  compact
                />
                <DetailField
                  label="Year Built"
                  value={property.yearBuilt ?? '—'}
                  compact
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={<SectionTitle icon={CheckCircle2} title="Status" />}
            />
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Current Status
                </p>
                <div className="mt-2">
                  <Badge tone={getStatusBadgeTone(statusMeta?.color)}>
                    {getStatusLabel(property.status, statuses)}
                  </Badge>
                </div>
              </div>

              {transitionStatuses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {transitionStatuses.map((status) => (
                    <button
                      key={status.id}
                      type="button"
                      disabled={statusUpdating}
                      onClick={() => onStatusChange(status.slug)}
                      className={`liquid-pill inline-flex cursor-pointer items-center rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60 ${getStatusActionClass(status.slug)}`}
                    >
                      Mark {status.label}
                    </button>
                  ))}
                </div>
              )}

              <p className="text-xs text-slate-500">
                Only valid transitions are shown based on the current status.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title={<SectionTitle icon={Star} title="Amenities" />}
            />
            <CardBody>
              {property.amenities.length === 0 ? (
                <p className="text-sm text-slate-500">No amenities listed.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {property.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2 rounded-xl bg-white/30 px-3 py-2 text-sm text-slate-700 backdrop-blur-sm dark:bg-white/5 dark:text-slate-300"
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 shadow-sm" />
                      {amenity}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <PropertyBuildingsPanel
            propertyId={property.id}
            buildings={property.buildings}
          />

          <PropertyDetailListingsPanel propertyId={property.id} />

          <Card>
            <CardHeader
              title={<SectionTitle icon={Clock3} title="Recent Activity" />}
            />
            <CardBody>
              <ul className="space-y-4">
                {activityItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id} className="flex gap-3">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full backdrop-blur-sm ${item.tone}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDateTime(item.at)} ·{' '}
                          {formatRelativeTime(item.at)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5 xl:sticky xl:top-6">
          <Card className="h-fit">
            <CardHeader
              title={
                <SectionTitle
                  icon={ImageIcon}
                  title={`Property Images${property.images.length > 0 ? ` (${property.images.length})` : ''}`}
                />
              }
            />
            <CardBody>
              <PropertyImageCarousel images={property.images} />
            </CardBody>
          </Card>

          <PropertyDetailOwnershipPanel owners={property.owners} />

          <PropertyDetailSaleAgentsPanel />
        </div>
      </div>
    </div>
  );
}
