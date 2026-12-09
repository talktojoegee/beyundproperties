import type { PublicPropertyListingDto } from '@saas/types';
import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  Car,
  Dumbbell,
  Flame,
  Leaf,
  Shield,
  Sun,
  Trees,
  Wifi,
  Waves,
  Zap,
  Check,
} from 'lucide-react';

export type ListingHighlight = {
  label: string;
  icon: LucideIcon;
};

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function listingPropertyFeatures(
  listing: PublicPropertyListingDto,
): ListingHighlight[] {
  const { property } = listing;
  const rows: ListingHighlight[] = [];

  if (property.kind) {
    rows.push({ label: titleCase(property.kind), icon: Building2 });
  }
  if (property.category) {
    rows.push({ label: titleCase(property.category), icon: Building2 });
  }
  if (property.estateName) {
    rows.push({ label: property.estateName, icon: Trees });
  }
  if (property.areaSqft) {
    rows.push({ label: `${property.areaSqft} sq ft`, icon: Building2 });
  }
  if (listing.listingType === 'sale') {
    rows.push({ label: 'Freehold / title transfer', icon: Shield });
  } else if (listing.listingType === 'rent') {
    rows.push({ label: 'Monthly tenancy', icon: Zap });
  } else {
    rows.push({ label: 'Commercial lease', icon: Building2 });
  }

  return rows.slice(0, 8);
}

const AMENITY_ICON_RULES: { pattern: RegExp; icon: LucideIcon }[] = [
  { pattern: /wifi|internet|fiber/i, icon: Wifi },
  { pattern: /pool|swim/i, icon: Waves },
  { pattern: /garage|parking|bay/i, icon: Car },
  { pattern: /security|cctv|lock/i, icon: Shield },
  { pattern: /gym|fitness/i, icon: Dumbbell },
  { pattern: /garden|playground|terrace|marina/i, icon: Leaf },
  { pattern: /solar|power|backup|borehole/i, icon: Sun },
  { pattern: /fire/i, icon: Flame },
];

export function amenityIcon(label: string): LucideIcon {
  const match = AMENITY_ICON_RULES.find((rule) => rule.pattern.test(label));
  return match?.icon ?? Check;
}
