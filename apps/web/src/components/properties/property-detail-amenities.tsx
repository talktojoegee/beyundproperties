'use client';

import { PROPERTY_AMENITY_GROUPS } from '../../lib/property-constants';
import { cn } from '@saas/ui';
import { Check, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { propertyEditHref } from '../../lib/property-utils';
import { useMemo } from 'react';

function AmenityChip({ label, index }: { label: string; index: number }) {
  return (
    <li
      className="property-amenity-chip liquid-pill"
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      <span
        className={cn(
          'inline-flex w-full items-center gap-2.5 rounded-2xl border border-line/90 bg-white/50 px-3.5 py-2.5',
          'text-sm font-medium text-ink-soft shadow-sm backdrop-blur-md',
          'transition-all duration-300 ease-out',
          'hover:-translate-y-0.5 hover:border-orange/25 hover:bg-paper hover:shadow-md',
          'dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10',
        )}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-soft to-cream-deep text-orange-deep shadow-inner dark:from-orange/20 dark:to-transparent dark:text-orange">
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        </span>
        <span className="leading-snug">{label}</span>
      </span>
    </li>
  );
}

export function PropertyDetailAmenities({
  amenities,
  property,
}: {
  amenities: string[];
  property: { id: string; slug?: string | null };
}) {
  const grouped = useMemo(() => {
    const selected = new Set(amenities);
    const sections: Array<{ title: string; items: string[] }> = [];
    const matched = new Set<string>();

    for (const group of PROPERTY_AMENITY_GROUPS) {
      const items = group.items.filter((item) => selected.has(item));
      if (items.length > 0) {
        items.forEach((item) => matched.add(item));
        sections.push({ title: group.title, items });
      }
    }

    const other = amenities.filter((item) => !matched.has(item));
    if (other.length > 0) {
      sections.push({ title: 'Also included', items: other });
    }

    return sections;
  }, [amenities]);

  if (amenities.length === 0) {
    return <AmenityEmpty property={property} />;
  }

  let chipIndex = 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 rounded-2xl border border-orange/15 bg-gradient-to-r from-orange-soft/40 to-transparent px-4 py-3 dark:border-orange/20 dark:from-orange/10">
        <Sparkles className="h-4 w-4 text-orange" />
        <p className="text-sm text-ink-soft dark:text-slate-300">
          <span className="font-semibold text-ink dark:text-slate-100">
            {amenities.length}
          </span>{' '}
          {amenities.length === 1 ? 'amenity' : 'amenities'} on this property
        </p>
      </div>
      {grouped.map((section) => (
        <div key={section.title}>
          <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {section.title}
          </h4>
          <ul className="grid gap-2 sm:grid-cols-2">
            {section.items.map((item) => {
              const i = chipIndex;
              chipIndex += 1;
              return <AmenityChip key={item} label={item} index={i} />;
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function AmenityEmpty({
  property,
}: {
  property: { id: string; slug?: string | null };
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-cream/30 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900/30">
      <Sparkles className="mx-auto h-8 w-8 text-orange/40" />
      <p className="mt-3 text-sm text-muted">
        No amenities yet — add what makes this property stand out.
      </p>
      <Link
        href={propertyEditHref(property)}
        className="liquid-pill mt-4 inline-flex rounded-full border border-orange/30 bg-orange-soft/50 px-4 py-2 text-sm font-semibold text-orange-deep transition hover:bg-orange-soft"
      >
        Add amenities
      </Link>
    </div>
  );
}
