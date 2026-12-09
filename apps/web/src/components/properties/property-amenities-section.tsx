'use client';

import { PROPERTY_AMENITY_GROUPS } from '../../lib/property-constants';
import { Label, Switch } from '@saas/ui';
import { Star } from 'lucide-react';

export interface PropertyAmenitiesSectionProps {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

export function PropertyAmenitiesSection({
  value,
  onChange,
  disabled = false,
}: PropertyAmenitiesSectionProps) {
  const toggle = (amenity: string) => {
    if (value.includes(amenity)) {
      onChange(value.filter((item) => item !== amenity));
      return;
    }
    onChange([...value, amenity]);
  };

  return (
    <div className="space-y-4">
      <Label className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
        <Star className="h-4 w-4 text-brand-600" />
        Amenities
      </Label>

      <div className="grid gap-6 md:grid-cols-2">
        {PROPERTY_AMENITY_GROUPS.map((group) => (
          <div key={group.title}>
            <h4 className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400">
              {group.title}
            </h4>
            <div className="space-y-1">
              {group.items.map((amenity) => {
                const id = `amenity-${amenity.replace(/\s+/g, '-').toLowerCase()}`;
                const labelId = `${id}-label`;
                const checked = value.includes(amenity);
                return (
                  <div
                    key={amenity}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <label
                      id={labelId}
                      htmlFor={id}
                      className="flex-1 cursor-pointer text-sm text-slate-700 dark:text-slate-300"
                    >
                      {amenity}
                    </label>
                    <Switch
                      id={id}
                      checked={checked}
                      disabled={disabled}
                      aria-labelledby={labelId}
                      onChange={() => toggle(amenity)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
