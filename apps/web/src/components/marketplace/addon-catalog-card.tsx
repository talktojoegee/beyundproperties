'use client';

import {
  AddonCatalogItemDto,
  AddonSubscriptionDto,
  TenantAddonDto,
} from '@saas/types';
import { Badge, Button, Checkbox, CurrencyDisplay, cn } from '@saas/ui';
import { CircleCheck, Eye } from 'lucide-react';
import { addonOffersTrial, isExpiredAddonEntitlement } from '@saas/constants';
import {
  getAddonActiveLabel,
  getAddonCheckoutAction,
  getAddonCheckoutActionLabel,
  getAddonLifecycleState,
  getAddonLifecycleLabel,
  getAddonScheduleCaption,
  findUnmetPaidDependency,
  formatPaidDependencyRequirement,
  isAddonActiveForTenant,
} from '../../lib/marketplace-utils';
import { isAddonCheckoutEligible } from './selection-toolbar';
import { AddonLifecycleActions } from './addon-lifecycle-actions';

export function AddonCatalogCard({
  addon,
  tenantAddon,
  subscription,
  catalogBySlug,
  installedBySlug,
  subscriptionBySlug,
  isSelected,
  isCheckingOut,
  enabledProvidersCount,
  onToggleSelect,
  onViewDetails,
  onCheckout,
  onAddToCart,
  onError,
  onBanner,
}: {
  addon: AddonCatalogItemDto;
  tenantAddon?: TenantAddonDto;
  subscription?: AddonSubscriptionDto;
  catalogBySlug: Map<string, AddonCatalogItemDto>;
  installedBySlug: Map<string, TenantAddonDto>;
  subscriptionBySlug: Map<string, AddonSubscriptionDto>;
  isSelected: boolean;
  isCheckingOut: boolean;
  enabledProvidersCount: number;
  onToggleSelect: () => void;
  onViewDetails: () => void;
  onCheckout: () => void;
  onAddToCart: () => void;
  onError: (message: string) => void;
  onBanner: (message: string) => void;
}) {
  const isActiveForTenant = isAddonActiveForTenant(tenantAddon, subscription);
  const lifecycle = getAddonLifecycleState(tenantAddon, subscription);
  const unmetPaidDependency = findUnmetPaidDependency(
    addon,
    catalogBySlug,
    installedBySlug,
    subscriptionBySlug,
  );
  const expired = Boolean(
    tenantAddon &&
      isExpiredAddonEntitlement({
        ...tenantAddon,
        currentPeriodEnd:
          tenantAddon.currentPeriodEnd ??
          subscription?.currentPeriodEnd ??
          null,
      }),
  );
  const activeLabel = getAddonActiveLabel(tenantAddon, subscription);
  const price = Number(addon.price);
  const isPaid = price > 0;
  const offersTrial = addonOffersTrial(price, addon.trialDays);
  const checkoutAction = getAddonCheckoutAction(tenantAddon, subscription);
  const scheduleCaption = getAddonScheduleCaption(tenantAddon, subscription, {
    isPaid,
  });
  const hasActiveSubscription = Boolean(
    subscription && ['active', 'trialing'].includes(subscription.status),
  );
  const canCheckout = isAddonCheckoutEligible(addon, hasActiveSubscription);

  return (
    <div
      className={cn(
        'relative flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900',
        isActiveForTenant
          ? 'border-emerald-300 dark:border-emerald-800'
          : 'border-slate-200 dark:border-slate-800',
      )}
    >
      {isActiveForTenant ? (
        <div
          className="absolute right-4 top-4 flex items-center gap-1.5"
          title={activeLabel}
        >
          <CircleCheck
            className="h-6 w-6 fill-emerald-500 text-white"
            aria-hidden
          />
          <span className="sr-only">{activeLabel}</span>
        </div>
      ) : null}

      <div className="mb-3 flex items-start gap-3">
        {canCheckout ? (
          <Checkbox
            checked={isSelected}
            onChange={onToggleSelect}
            aria-label={`Select ${addon.name}`}
            className="mt-1"
          />
        ) : (
          <span className="mt-1 h-4 w-4 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2 pr-8">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {addon.name}
            </h3>
          </div>
          {isActiveForTenant ? (
            <Badge tone="green" className="mt-2 capitalize">
              {activeLabel}
            </Badge>
          ) : lifecycle === 'installed_inactive' ? (
            <Badge tone="amber" className="mt-2">
              {getAddonLifecycleLabel(lifecycle)}
            </Badge>
          ) : expired ? (
            <Badge tone="amber" className="mt-2">
              Expired
            </Badge>
          ) : null}
          <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
            {addon.description}
          </p>
        </div>
      </div>

      <p className="mb-3 font-semibold text-slate-900 dark:text-slate-100">
        {isPaid ? (
          <CurrencyDisplay amount={addon.price} suffix="/mo" />
        ) : (
          'Free'
        )}
      </p>

      {scheduleCaption ? (
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          {scheduleCaption}
        </p>
      ) : null}

      {(addon.dependencies ?? []).length > 0 ? (
        <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
          Requires:{' '}
          {(addon.dependencies ?? [])
            .map((slug) => catalogBySlug.get(slug)?.name ?? slug)
            .join(', ')}
        </p>
      ) : null}

      <div className="mt-auto flex flex-col gap-2">
        <AddonLifecycleActions
          addon={addon}
          tenantAddon={tenantAddon}
          subscription={subscription}
          isPaid={isPaid}
          offersTrial={offersTrial}
          enabledProvidersCount={enabledProvidersCount}
          isCheckingOut={isCheckingOut}
          unmetPaidDependency={unmetPaidDependency}
          onCheckout={onCheckout}
          onError={onError}
          onBanner={onBanner}
          compact
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={onViewDetails}
        >
          <Eye className="mr-2 h-4 w-4" />
          View details
        </Button>
        {isPaid ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isCheckingOut || enabledProvidersCount === 0}
              onClick={() => {
                if (unmetPaidDependency) {
                  onError(
                    formatPaidDependencyRequirement(
                      addon.name,
                      unmetPaidDependency.name,
                    ),
                  );
                  return;
                }
                onCheckout();
              }}
            >
              {isCheckingOut
                ? 'Opening payment…'
                : getAddonCheckoutActionLabel(checkoutAction)}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onAddToCart}
            >
              Add to cart
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
