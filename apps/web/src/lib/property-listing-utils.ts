import { PROPERTY_LISTING_STATUS_OPTIONS } from '@saas/constants';
import { getDefaultCurrencySymbol } from '@saas/ui';
import type { PropertyListingStatus, PropertyListingType } from '@saas/types';

type BadgeTone =
  | 'gray'
  | 'green'
  | 'red'
  | 'amber'
  | 'blue'
  | 'brand'
  | 'violet';

const STATUS_COLOR_MAP: Record<string, BadgeTone> = {
  gray: 'gray',
  green: 'green',
  red: 'red',
  amber: 'amber',
  blue: 'blue',
  brand: 'brand',
  violet: 'violet',
};

export type ListingPriceDisplay = {
  amount: string | null;
  label: string;
  period: string | null;
  emptyLabel: string;
};

export function getListingPriceDisplay(listing: {
  listingType: PropertyListingType;
  price: string | null;
  rentalPrice: string | null;
}): ListingPriceDisplay {
  switch (listing.listingType) {
    case 'sale':
      return {
        amount: listing.price,
        label: 'Sale price',
        period: null,
        emptyLabel: 'Price on request',
      };
    case 'rent':
      return {
        amount: listing.rentalPrice,
        label: 'Monthly rent',
        period: '/month',
        emptyLabel: 'Rent on request',
      };
    case 'lease':
      if (listing.rentalPrice) {
        return {
          amount: listing.rentalPrice,
          label: 'Lease rate',
          period: '/month',
          emptyLabel: 'Lease terms on request',
        };
      }
      return {
        amount: listing.price,
        label: 'Lease amount',
        period: null,
        emptyLabel: 'Lease terms on request',
      };
    default:
      return {
        amount: listing.price ?? listing.rentalPrice,
        label: 'Price',
        period: null,
        emptyLabel: 'Price on request',
      };
  }
}

export function getListingPriceFieldLabels(listingType: PropertyListingType): {
  saleLabel: string;
  rentalLabel: string;
  saleHint: string;
  rentalHint: string;
  showSaleField: boolean;
  showRentalField: boolean;
} {
  const symbol = getDefaultCurrencySymbol();
  switch (listingType) {
    case 'sale':
      return {
        saleLabel: `Sale price (${symbol})`,
        rentalLabel: '',
        saleHint: 'Suggested from property listing price',
        rentalHint: '',
        showSaleField: true,
        showRentalField: false,
      };
    case 'rent':
      return {
        saleLabel: '',
        rentalLabel: `Monthly rent (${symbol})`,
        rentalHint: 'Suggested from property rental price',
        saleHint: '',
        showSaleField: false,
        showRentalField: true,
      };
    case 'lease':
      return {
        saleLabel: `Lease amount (${symbol})`,
        rentalLabel: `Lease rate (${symbol}/month)`,
        saleHint: 'Total lease value if not charging monthly',
        rentalHint: 'Suggested from property rental price',
        showSaleField: true,
        showRentalField: true,
      };
    default:
      return {
        saleLabel: `Sale price (${symbol})`,
        rentalLabel: `Rental price (${symbol}/month)`,
        saleHint: '',
        rentalHint: '',
        showSaleField: true,
        showRentalField: true,
      };
  }
}

export function toListingPriceAmount(
  value: number | string | null | undefined,
): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return String(value);
}

export function getListingStatusLabel(status: PropertyListingStatus): string {
  return (
    PROPERTY_LISTING_STATUS_OPTIONS.find((item) => item.value === status)
      ?.label ?? status.replace(/_/g, ' ')
  );
}

export function getListingStatusBadgeTone(status: PropertyListingStatus): BadgeTone {
  const color =
    PROPERTY_LISTING_STATUS_OPTIONS.find((item) => item.value === status)
      ?.color ?? 'gray';
  return STATUS_COLOR_MAP[color] ?? 'gray';
}

export function getListingTypeLabel(type: string): string {
  switch (type) {
    case 'sale':
      return 'For Sale';
    case 'rent':
      return 'For Rent';
    case 'lease':
      return 'For Lease';
    default:
      return type;
  }
}

export function formatListingExpiry(expiresAt: string | null): string | null {
  if (!expiresAt) {
    return null;
  }
  const date = new Date(expiresAt);
  const days = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return 'Expired';
  }
  if (days === 0) {
    return 'Expires today';
  }
  if (days === 1) {
    return 'Expires tomorrow';
  }
  if (days <= 7) {
    return `Expires in ${days} days`;
  }
  return `Expires ${date.toLocaleDateString()}`;
}
