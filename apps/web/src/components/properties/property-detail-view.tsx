'use client';

import {
  usePropertyCategoryOptionsAll,
  usePropertyKindOptionsAll,
} from '@saas/hooks';
import type { PropertyDetailDto, PropertyStatusOptionDto } from '@saas/types';
import { Button, Card, CardBody, CardHeader, cn } from '@saas/ui';
import {
  CheckCircle2,
  Clock3,
  Info,
  MapPin,
  Pencil,
  Plus,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { ReactNode } from 'react';
import { PropertyBuildingsPanel } from './property-buildings-panel';
import {
  PropertyDetailHero,
  PropertyDetailHeroEditLink,
} from './property-detail-hero';
import { PropertyDetailAmenities } from './property-detail-amenities';
import { PropertyDetailStatStrip } from './property-detail-stat-strip';
import { PropertyDetailStatusActions } from './property-detail-status-actions';
import { PropertyDetailListingsPanel } from './property-detail-listings-panel';
import {
  PropertyDetailOwnershipPanel,
  PropertyDetailSaleAgentsPanel,
} from './property-detail-sidebar-panels';
import { PROPERTY_COUNTRY_OPTIONS } from '../../lib/property-constants';
import {
  getStatusLabel,
  propertyEditHref,
  sanitizePropertyHtml,
} from '../../lib/property-utils';

const sectionShell =
  'overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm dark:border-white/10 dark:bg-slate-900/70';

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

  const kindLabel = property.kind
    ? getLookupLabel(property.kind, kindOptions)
    : undefined;
  const categoryLabel = property.category
    ? getLookupLabel(property.category, categoryOptions)
    : undefined;

  return (
    <div className="space-y-8">
      <PropertyDetailHero
        property={property}
        statuses={statuses}
        kindLabel={kindLabel !== '—' ? kindLabel : undefined}
        categoryLabel={categoryLabel !== '—' ? categoryLabel : undefined}
        toolbar={
          <>
            <PropertyDetailHeroEditLink property={property} />
            <Link href="/dashboard/properties/manage">
              <Button
                size="sm"
                variant="outline"
                className="border-white/40 bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 hover:text-white"
              >
                Portfolio
              </Button>
            </Link>
          </>
        }
      />

      <PropertyDetailStatStrip
        bedrooms={property.bedrooms}
        bathrooms={property.bathrooms}
        areaSqft={property.areaSqft}
        yearBuilt={property.yearBuilt}
        listingPrice={property.listingPrice}
        rentalPrice={property.rentalPrice}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
        <div className="space-y-6">
          <Card className={sectionShell}>
            <CardHeader title={<SectionTitle icon={Info} title="Overview" />} />
            <CardBody className="space-y-4">
              {property.estateId && property.estateName ? (
                <DetailField
                  label="Estate / Community"
                  value={
                    <Link
                      href={`/dashboard/properties/estates/${property.estateId}`}
                      className="text-brand-600 hover:underline"
                    >
                      {property.estateName}
                    </Link>
                  }
                />
              ) : null}
              {property.description ? (
                <div
                  className="rich-text-content text-sm leading-relaxed text-slate-600 dark:text-slate-300 [&_a]:text-brand-600 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{
                    __html: sanitizePropertyHtml(property.description),
                  }}
                />
              ) : (
                <p className="text-sm text-slate-500">
                  No description yet.{' '}
                  <Link
                    href={propertyEditHref(property)}
                    className="font-medium text-brand-600 hover:underline"
                  >
                    Add one
                  </Link>
                </p>
              )}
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

          <Card className={sectionShell}>
            <CardHeader
              title={<SectionTitle icon={MapPin} title="Location" />}
            />
            <CardBody>
              <div className="grid gap-4 sm:grid-cols-2">
                <DetailField
                  label="Address"
                  value={addressLine || '—'}
                  className="sm:col-span-2"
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

          <Card className={sectionShell}>
            <CardHeader
              title={<SectionTitle icon={Star} title="Amenities" />}
            />
            <CardBody>
              <PropertyDetailAmenities
                amenities={property.amenities}
                property={property}
              />
            </CardBody>
          </Card>

          <PropertyBuildingsPanel
            propertyId={property.id}
            propertySlug={property.slug}
            buildings={property.buildings}
          />

          <PropertyDetailListingsPanel propertyId={property.id} />

          <Card className={sectionShell}>
            <CardHeader
              title={<SectionTitle icon={Clock3} title="Timeline" />}
            />
            <CardBody>
              <ul className="relative space-y-6 border-l border-slate-200 pl-6 dark:border-slate-700">
                {activityItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id} className="relative">
                      <span
                        className={`absolute -left-[1.65rem] flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${item.tone}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateTime(item.at)} ·{' '}
                        {formatRelativeTime(item.at)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card className={sectionShell}>
            <CardHeader
              title={<SectionTitle icon={CheckCircle2} title="Status" />}
            />
            <CardBody>
              <PropertyDetailStatusActions
                currentLabel={getStatusLabel(property.status, statuses)}
                statusMeta={statusMeta}
                transitions={transitionStatuses}
                disabled={statusUpdating}
                onSelect={onStatusChange}
              />
            </CardBody>
          </Card>

          <PropertyDetailOwnershipPanel owners={property.owners} />

          <PropertyDetailSaleAgentsPanel propertyId={property.id} />
        </div>
      </div>
    </div>
  );
}
