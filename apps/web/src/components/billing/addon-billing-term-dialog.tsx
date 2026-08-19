'use client';

import {
  ADDON_BILLING_TERMS,
  AddonBillingTermMonths,
  addAddonBillingMonths,
  getAddonBillingTermLabel,
  getAddonCatalogBilling,
  getAddonCheckoutAmount,
  getAddonPeriodStart,
} from '@saas/constants';
import { AddonCatalogItemDto } from '@saas/types';
import { Button, CurrencyDisplay, Dialog, cn } from '@saas/ui';
import { useEffect, useMemo, useState } from 'react';
import {
  AddonCheckoutAction,
  formatAddonDate,
  getAddonCheckoutActionLabel,
} from '../../lib/marketplace-utils';

export function AddonBillingTermDialog({
  open,
  addon,
  action,
  currentPeriodEnd,
  confirming = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  addon: AddonCatalogItemDto | null;
  action: AddonCheckoutAction;
  currentPeriodEnd?: string | null;
  confirming?: boolean;
  onClose: () => void;
  onConfirm: (termMonths: AddonBillingTermMonths) => void;
}) {
  const [selected, setSelected] = useState<AddonBillingTermMonths>(1);

  useEffect(() => {
    if (open) {
      setSelected(1);
    }
  }, [open, addon?.slug]);

  const billing = getAddonCatalogBilling(addon);
  const monthlyPrice = Number(addon?.price ?? 0);
  const periodStart = getAddonPeriodStart(currentPeriodEnd);
  const actionLabel = getAddonCheckoutActionLabel(action);

  const options = useMemo(
    () =>
      ADDON_BILLING_TERMS.map((months) => {
        const amount = getAddonCheckoutAmount(monthlyPrice, billing, months);
        const endsAt = addAddonBillingMonths(periodStart, months);
        const monthlyEquivalent =
          months > 1 ? Math.round((amount / months) * 100) / 100 : amount;
        const savings =
          months === 12 ? monthlyPrice * 12 - amount : 0;

        return { months, amount, endsAt, monthlyEquivalent, savings };
      }),
    [billing, monthlyPrice, periodStart],
  );

  if (!addon) {
    return null;
  }

  const description =
    action === 'extend'
      ? `Add time to ${addon.name}. Access continues from ${formatAddonDate(periodStart) ?? 'today'}.`
      : action === 'renew'
        ? `Choose how long to restore ${addon.name}.`
        : `Choose how long to subscribe to ${addon.name}.`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`${actionLabel} ${addon.name}`}
      description={description}
      size="md"
    >
      <div className="space-y-3">
        {options.map((option) => {
          const isSelected = selected === option.months;
          return (
            <button
              key={option.months}
              type="button"
              onClick={() => setSelected(option.months)}
              className={cn(
                'w-full rounded-xl border p-4 text-left transition',
                isSelected
                  ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200 dark:border-brand-400 dark:bg-brand-950/40 dark:ring-brand-900'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {getAddonBillingTermLabel(option.months)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {action === 'extend' ? 'New expiry' : 'Access until'}{' '}
                    {formatAddonDate(option.endsAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    <CurrencyDisplay amount={option.amount} />
                  </p>
                  {option.months > 1 ? (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      <CurrencyDisplay
                        amount={option.monthlyEquivalent}
                        suffix="/mo"
                      />
                    </p>
                  ) : null}
                  {option.savings > 0 ? (
                    <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Save <CurrencyDisplay amount={option.savings} />
                    </p>
                  ) : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onClose} disabled={confirming}>
          Cancel
        </Button>
        <Button
          type="button"
          disabled={confirming}
          onClick={() => onConfirm(selected)}
        >
          {confirming
            ? 'Opening payment…'
            : `Pay ${getAddonBillingTermLabel(selected)}`}
        </Button>
      </div>
    </Dialog>
  );
}
