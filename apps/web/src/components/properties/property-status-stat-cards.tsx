'use client';

import type { PropertyStatusStatDto } from '@saas/types';
import { ColorStatCard } from '@saas/ui';
import { Building2 } from 'lucide-react';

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
      <div className="mb-6 flex gap-4 overflow-x-auto pb-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-[132px] min-w-[200px] shrink-0 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  const items = stats?.byStatus ?? [];

  return (
    <div className="mb-6 flex gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600">
      <div className="min-w-[200px] shrink-0">
        <ColorStatCard
          label="All properties"
          value={stats?.total ?? 0}
          hint="Entire portfolio"
          color="indigo"
          icon={<Building2 className="h-5 w-5" />}
          active={!activeStatus}
          onClick={() => onStatusChange('')}
        />
      </div>
      {items.map((item, index) => (
        <div key={item.slug} className="min-w-[200px] shrink-0">
          <ColorStatCard
            label={item.label}
            value={item.count}
            hint={`Status: ${item.label}`}
            color={mapStatusColorToCardColor(item.color, index)}
            active={activeStatus === item.slug}
            onClick={() =>
              onStatusChange(activeStatus === item.slug ? '' : item.slug)
            }
            dense
          />
        </div>
      ))}
    </div>
  );
}
