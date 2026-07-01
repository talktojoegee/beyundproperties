'use client';

import { PROPERTY_AMENITY_GROUPS } from '../../lib/property-constants';
import { Checkbox, Label } from '@saas/ui';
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
            <div className="space-y-2">
              {group.items.map((amenity) => {
                const id = `amenity-${amenity.replace(/\s+/g, '-').toLowerCase()}`;
                return (
                  <label
                    key={amenity}
                    htmlFor={id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <Checkbox
                      id={id}
                      checked={value.includes(amenity)}
                      disabled={disabled}
                      onChange={() => toggle(amenity)}
                    />
                    <span>{amenity}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
