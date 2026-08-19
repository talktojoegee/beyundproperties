'use client';

import { AddonCatalogItemDto } from '@saas/types';
import { Button, Checkbox } from '@saas/ui';

export function SelectionToolbar({
  selectedCount,
  totalCount,
  allSelected,
  onToggleAll,
  onCheckoutSelected,
  checkoutPending,
  label = 'addons',
}: {
  selectedCount: number;
  totalCount: number;
  allSelected: boolean;
  onToggleAll: () => void;
  onCheckoutSelected: () => void;
  checkoutPending?: boolean;
  label?: string;
}) {
  if (totalCount === 0) {
    return null;
  }

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
        <Checkbox
          checked={allSelected}
          onChange={onToggleAll}
          aria-label={`Select all ${label}`}
        />
        <span>
          Select all ({totalCount} {label})
        </span>
      </label>
      <Button
        type="button"
        size="sm"
        disabled={selectedCount === 0 || checkoutPending}
        onClick={onCheckoutSelected}
      >
        {checkoutPending
          ? 'Opening payment…'
          : `Checkout selected${selectedCount > 0 ? ` (${selectedCount})` : ''}`}
      </Button>
    </div>
  );
}

export function isAddonCheckoutEligible(
  addon: AddonCatalogItemDto,
  hasActiveSubscription: boolean,
): boolean {
  return Number(addon.price) > 0 && !hasActiveSubscription;
}
