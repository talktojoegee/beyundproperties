'use client';

import type { PropertyStatusStatDto } from '@saas/types';
import { ColorStatCard } from '@saas/ui';
import {
  BadgeCheck,
  Building2,
  CircleDashed,
  CircleOff,
  Handshake,
  KeyRound,
  PauseCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';

const CARD_COLORS: Array<
  'brand' | 'violet' | 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo'
> = ['brand', 'blue', 'emerald', 'amber', 'violet', 'rose', 'indigo'];

function mapStatusColorToCardColor(
  color: string,
  index: number,
): (typeof CARD_COLORS)[number] {
  switch (color) {
    case 'green':
      return 'emerald';
    case 'blue':
      return 'blue';
    case 'amber':
      return 'amber';
    case 'violet':
      return 'violet';
    case 'red':
      return 'rose';
    case 'brand':
      return 'brand';
    default:
      return CARD_COLORS[index % CARD_COLORS.length];
  }
}

function statusIcon(slug: string, label: string): ReactNode {
  const key = `${slug} ${label}`.toLowerCase();
  if (key.includes('active') && !key.includes('inactive')) {
    return <BadgeCheck className="h-5 w-5" />;
  }
  if (key.includes('inactive')) {
    return <CircleOff className="h-5 w-5" />;
  }
  if (key.includes('transaction')) {
    return <Handshake className="h-5 w-5" />;
  }
  if (key.includes('sold')) {
    return <BadgeCheck className="h-5 w-5" />;
  }
  if (key.includes('rent')) {
    return <KeyRound className="h-5 w-5" />;
  }
  if (key.includes('archiv') || key.includes('closed')) {
    return <PauseCircle className="h-5 w-5" />;
  }
  return <CircleDashed className="h-5 w-5" />;
}

export function PropertyStatusStatCards({
  stats,
  isLoading,
  activeStatus,
  onStatusChange,
}: {
  stats?: { total: number; byStatus: PropertyStatusStatDto[] };
  isLoading?: boolean;
  activeStatus: string;
  onStatusChange: (status: string) => void;
}) {
  if (isLoading) {
    return (
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  const items = stats?.byStatus ?? [];

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      <ColorStatCard
        label="All properties"
        value={stats?.total ?? 0}
        hint="Entire portfolio"
        color="indigo"
        icon={<Building2 className="h-5 w-5" />}
        active={!activeStatus}
        onClick={() => onStatusChange('')}
      />
      {items.map((item, index) => (
        <ColorStatCard
          key={item.slug}
          label={item.label}
          value={item.count}
          hint={
            activeStatus === item.slug
              ? 'Showing this status'
              : 'Click to filter'
          }
          color={mapStatusColorToCardColor(item.color, index)}
          icon={statusIcon(item.slug, item.label)}
          active={activeStatus === item.slug}
          onClick={() =>
            onStatusChange(activeStatus === item.slug ? '' : item.slug)
          }
        />
      ))}
    </div>
  );
}
