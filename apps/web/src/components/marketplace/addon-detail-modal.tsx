'use client';

import { useActivateAddon, useCheckout, useInstallAddon } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  AddonCatalogItemDto,
  AddonSubscriptionDto,
  TenantAddonDto,
} from '@saas/types';
import { useCartStore } from '@saas/stores';
import { Badge, Button, CurrencyDisplay, Dialog } from '@saas/ui';
import { Check, CircleCheck, ShoppingCart, Sparkles } from 'lucide-react';
import { normalizeAddonCatalogItem } from '../../lib/addon-catalog-utils';
import {
  getAddonActiveLabel,
  isAddonActiveForTenant,
} from '../../lib/marketplace-utils';

function formatDate(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function SubscriptionDates({
  tenantAddon,
  subscription,
}: {
  tenantAddon?: TenantAddonDto;
  subscription?: AddonSubscriptionDto;
}) {
  if (!tenantAddon && !subscription) {
    return null;
  }

  const rows: Array<{ label: string; value: string }> = [];

  const installedAt = formatDate(tenantAddon?.installedAt);
  if (installedAt) {
    rows.push({ label: 'Installed', value: installedAt });
  }

  const trialEndsAt = formatDate(tenantAddon?.trialEndsAt);
  if (trialEndsAt && tenantAddon?.status === 'trial') {
    rows.push({ label: 'Trial ends', value: trialEndsAt });
  }

  const activatedAt = formatDate(tenantAddon?.activatedAt);
  if (activatedAt) {
    rows.push({ label: 'Activated', value: activatedAt });
  }

  const periodEnd = formatDate(subscription?.currentPeriodEnd);
  if (periodEnd && subscription) {
    rows.push({
      label: subscription.cancelAtPeriodEnd ? 'Ends on' : 'Renews on',
      value: periodEnd,
    });
  }

  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
      <p className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
        Your subscription
      </p>
      <dl className="grid gap-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              {row.label}
            </dt>
            <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function AddonDetailModal({
  addon,
  catalog,
  tenantAddon,
  subscription,
  open,
  onClose,
  onSelectAddon,
  selectedProvider,
  enabledProvidersCount,
  onError,
  onBanner,
}: {
  addon: AddonCatalogItemDto | null;
  catalog: AddonCatalogItemDto[];
  tenantAddon?: TenantAddonDto;
  subscription?: AddonSubscriptionDto;
  open: boolean;
  onClose: () => void;
  onSelectAddon: (slug: string) => void;
  selectedProvider?: string;
  enabledProvidersCount: number;
  onError: (message: string) => void;
  onBanner: (message: string) => void;
}) {
  const installAddon = useInstallAddon();
  const activateAddon = useActivateAddon();
  const checkout = useCheckout();
  const addItem = useCartStore((state) => state.addItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const inCart = useCartStore((state) =>
    addon ? state.items.some((item) => item.slug === addon.slug) : false,
  );

  if (!addon) {
    return null;
  }

  const normalizedAddon = normalizeAddonCatalogItem(addon, catalog);
  const price = Number(normalizedAddon.price);
  const isPaid = price > 0;
  const isInstalled = Boolean(tenantAddon);
  const isActiveForTenant = isAddonActiveForTenant(tenantAddon, subscription);
  const activeLabel = getAddonActiveLabel(tenantAddon, subscription);
  const hasActiveSubscription =
    subscription && ['active', 'trialing'].includes(subscription.status);
  const relatedAddons = catalog.filter((item) =>
    (normalizedAddon.relatedAddons ?? []).includes(item.slug),
  );

  async function handleInstall() {
    try {
      await installAddon.mutateAsync(addon.slug);
      onBanner(`${addon.name} trial started.`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Install failed.');
    }
  }

  async function handleActivate() {
    try {
      await activateAddon.mutateAsync(addon.slug);
      onBanner(`${addon.name} is active.`);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Activation failed.');
    }
  }

  async function handleSubscribeNow() {
    try {
      if (!isInstalled) {
        await installAddon.mutateAsync(addon.slug);
      }
      await checkout.mutateAsync({
        addonSlug: addon.slug,
        ...(selectedProvider
          ? { provider: selectedProvider as 'stripe' | 'paystack' }
          : {}),
      });
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Checkout failed.');
    }
  }

  function handleAddToCart() {
    addItem({
      slug: addon.slug,
      name: addon.name,
      price: addon.price,
    });
    onBanner(`${addon.name} added to cart. Checkout anytime in Billing.`);
  }

  const busy =
    installAddon.isPending || activateAddon.isPending || checkout.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={normalizedAddon.name}
      description={normalizedAddon.description ?? undefined}
      size="xl"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isPaid ? (
              <CurrencyDisplay amount={normalizedAddon.price} suffix="/mo" />
            ) : (
              'Free'
            )}
          </p>
          {isActiveForTenant && (
            <Badge
              tone="green"
              className="inline-flex items-center gap-1 capitalize"
            >
              <CircleCheck className="h-3.5 w-3.5 fill-emerald-500 text-white" />
              {activeLabel}
            </Badge>
          )}
          {subscription?.cancelAtPeriodEnd && (
            <Badge tone="amber">Cancels at period end</Badge>
          )}
        </div>

        <SubscriptionDates
          tenantAddon={tenantAddon}
          subscription={subscription}
        />

        <section>
          <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            What it does
          </h3>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {normalizedAddon.longDescription ?? normalizedAddon.description}
          </p>
        </section>

        {normalizedAddon.businessBenefits.length > 0 && (
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Sparkles className="h-4 w-4 text-brand-500" />
              How it helps your business
            </h3>
            <ul className="space-y-2">
              {normalizedAddon.businessBenefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {normalizedAddon.dependencies.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Requires
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {normalizedAddon.dependencies.join(', ')}
              {!isInstalled &&
                ' — installed automatically when you start a trial.'}
            </p>
          </section>
        )}

        {relatedAddons.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Works well with
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {relatedAddons.map((related) => (
                <button
                  key={related.slug}
                  type="button"
                  onClick={() => onSelectAddon(related.slug)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-left transition hover:border-brand-300 hover:bg-brand-50/50 dark:border-slate-800 dark:hover:border-brand-700 dark:hover:bg-brand-950/20"
                >
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {related.name}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {related.description}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:flex-wrap dark:border-slate-800">
          {!isInstalled ? (
            <>
              <Button
                type="button"
                className="sm:flex-1"
                disabled={busy}
                onClick={() => void handleInstall()}
              >
                {installAddon.isPending ? 'Starting trial...' : 'Start trial'}
              </Button>
              {isPaid && (
                <Button
                  type="button"
                  variant="outline"
                  className="sm:flex-1"
                  disabled={busy || enabledProvidersCount === 0}
                  onClick={() => void handleSubscribeNow()}
                >
                  {checkout.isPending ? 'Redirecting...' : 'Subscribe now'}
                </Button>
              )}
            </>
          ) : isPaid && !hasActiveSubscription ? (
            <Button
              type="button"
              className="sm:flex-1"
              disabled={busy || enabledProvidersCount === 0}
              onClick={() => void handleSubscribeNow()}
            >
              {checkout.isPending ? 'Redirecting...' : 'Subscribe now'}
            </Button>
          ) : tenantAddon?.status === 'trial' ? (
            <Button
              type="button"
              variant="outline"
              className="sm:flex-1"
              disabled={busy}
              onClick={() => void handleActivate()}
            >
              {activateAddon.isPending ? 'Activating...' : 'Activate'}
            </Button>
          ) : null}

          {isPaid && !hasActiveSubscription && (
            <Button
              type="button"
              variant={inCart ? 'outline' : 'secondary'}
              disabled={busy}
              onClick={() => {
                if (inCart) {
                  removeItem(addon.slug);
                  onBanner(`${addon.name} removed from cart.`);
                  return;
                }
                handleAddToCart();
              }}
            >
              <ShoppingCart className="mr-2 h-4 w-4" />
              {inCart ? 'Remove from cart' : 'Add to cart'}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
