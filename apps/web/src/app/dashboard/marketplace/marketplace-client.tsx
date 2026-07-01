'use client';

import {
  useBillingProviders,
  useCheckout,
  useInstallAddon,
  useInstalledAddons,
  useMarketplaceCatalog,
  useSubscriptions,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { useCartStore } from '@saas/stores';
import { AddonCatalogItemDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  Checkbox,
  CurrencyDisplay,
  SearchableSelect,
  cn,
} from '@saas/ui';
import { getApiClient } from '@saas/web-auth';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, ShoppingCart, CircleCheck } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AddonDetailModal } from '../../../components/marketplace/addon-detail-modal';
import {
  isAddonCheckoutEligible,
  SelectionToolbar,
} from '../../../components/marketplace/selection-toolbar';
import {
  getCheckoutQueue,
  startCheckoutQueue,
} from '../../../lib/checkout-queue';
import {
  getAddonActiveLabel,
  isAddonActiveForTenant,
} from '../../../lib/marketplace-utils';

export function MarketplaceClient() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const checkoutStatus = searchParams.get('checkout');
  const checkoutAddon = searchParams.get('addon');

  const { data: catalog, isLoading: catalogLoading } = useMarketplaceCatalog();
  const { data: installed } = useInstalledAddons();
  const { data: subscriptions } = useSubscriptions();
  const { data: providers } = useBillingProviders();
  const installAddon = useInstallAddon();
  const checkout = useCheckout();
  const addItem = useCartStore((state) => state.addItem);
  const cartCount = useCartStore((state) => state.items.length);

  const [selectedAddonSlug, setSelectedAddonSlug] = useState<string | null>(
    null,
  );
  const [selectedSlugs, setSelectedSlugs] = useState<Set<string>>(new Set());
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkoutSlug, setCheckoutSlug] = useState<string | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);

  const enabledProviders = useMemo(
    () => (providers ?? []).filter((p) => p.enabled),
    [providers],
  );

  const providerOptions = useMemo(
    () =>
      enabledProviders.map((provider) => ({
        value: provider.provider,
        label: provider.name,
      })),
    [enabledProviders],
  );

  const installedBySlug = useMemo(
    () => new Map((installed ?? []).map((item) => [item.addonSlug, item])),
    [installed],
  );
  const subscriptionBySlug = useMemo(
    () => new Map((subscriptions ?? []).map((item) => [item.addonSlug, item])),
    [subscriptions],
  );

  const selectedAddon =
    catalog?.find((item) => item.slug === selectedAddonSlug) ?? null;

  const eligibleAddons = useMemo(
    () =>
      (catalog ?? []).filter((addon) => {
        const subscription = subscriptionBySlug.get(addon.slug);
        const hasActiveSubscription = Boolean(
          subscription && ['active', 'trialing'].includes(subscription.status),
        );
        return isAddonCheckoutEligible(addon, hasActiveSubscription);
      }),
    [catalog, subscriptionBySlug],
  );

  const allSelected =
    eligibleAddons.length > 0 &&
    eligibleAddons.every((addon) => selectedSlugs.has(addon.slug));

  useEffect(() => {
    setQueuedCount(getCheckoutQueue().length);
  }, [checkoutStatus, banner]);

  useEffect(() => {
    if (checkoutStatus !== 'success' || !checkoutAddon) {
      return;
    }

    let cancelled = false;

    void (async () => {
      setBanner(
        `Checkout completed for ${checkoutAddon}. Activating your addon...`,
      );

      for (let attempt = 0; attempt < 8 && !cancelled; attempt += 1) {
        try {
          await getApiClient().post(
            `/billing/subscriptions/${checkoutAddon}/sync`,
          );
        } catch {
          // Retry until payment is confirmed.
        }

        await queryClient.refetchQueries({ queryKey: ['marketplace'] });
        await queryClient.refetchQueries({ queryKey: ['auth', 'permissions'] });
        await queryClient.refetchQueries({ queryKey: ['billing'] });

        const latestInstalled = queryClient.getQueryData<
          Array<{ addonSlug: string; status: string }>
        >(['marketplace', 'installed']);
        const tenantAddon = latestInstalled?.find(
          (item) => item.addonSlug === checkoutAddon,
        );

        if (tenantAddon?.status === 'active') {
          const remaining = getCheckoutQueue().length;
          setQueuedCount(remaining);
          setSelectedSlugs((current) => {
            const next = new Set(current);
            next.delete(checkoutAddon);
            return next;
          });
          setBanner(
            remaining > 0
              ? `${checkoutAddon} is active. ${remaining} more addon(s) ready to checkout.`
              : `${checkoutAddon} is active and ready in your sidebar.`,
          );
          break;
        }

        await new Promise((resolve) => window.setTimeout(resolve, 1500));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [checkoutStatus, checkoutAddon, queryClient]);

  useEffect(() => {
    if (checkoutStatus === 'cancelled') {
      setBanner('Checkout was cancelled.');
    }
  }, [checkoutStatus]);

  useEffect(() => {
    if (!selectedProvider && enabledProviders.length > 0) {
      setSelectedProvider(enabledProviders[0].provider);
    }
  }, [enabledProviders, selectedProvider]);

  function toggleSlug(slug: string) {
    setSelectedSlugs((current) => {
      const next = new Set(current);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedSlugs(new Set());
      return;
    }
    setSelectedSlugs(new Set(eligibleAddons.map((addon) => addon.slug)));
  }

  async function handleCheckout(slug: string, queueRemaining: string[] = []) {
    if (enabledProviders.length === 0) {
      setError('No payment provider is configured.');
      return;
    }

    setError(null);
    setCheckoutSlug(slug);
    if (queueRemaining.length > 0) {
      startCheckoutQueue(queueRemaining);
      setQueuedCount(queueRemaining.length);
    }

    try {
      if (!installedBySlug.get(slug)) {
        await installAddon.mutateAsync(slug);
      }

      await checkout.mutateAsync({
        addonSlug: slug,
        ...(selectedProvider
          ? { provider: selectedProvider as 'stripe' | 'paystack' }
          : {}),
        successUrl: `${window.location.origin}/dashboard/marketplace?checkout=success&addon=${slug}`,
        cancelUrl: `${window.location.origin}/dashboard/marketplace?checkout=cancelled&addon=${slug}`,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Checkout failed.');
    } finally {
      setCheckoutSlug(null);
    }
  }

  async function handleCheckoutSelected() {
    const slugs = eligibleAddons
      .map((addon) => addon.slug)
      .filter((slug) => selectedSlugs.has(slug));

    if (slugs.length === 0) {
      return;
    }

    const { current, remaining } = startCheckoutQueue(slugs.slice(1));
    if (!current) {
      return;
    }

    setQueuedCount(remaining.length);
    await handleCheckout(current, remaining);
  }

  async function handleCheckoutNextInQueue() {
    const queue = getCheckoutQueue();
    if (queue.length === 0) {
      setQueuedCount(0);
      return;
    }

    const { current, remaining } = startCheckoutQueue(queue);
    if (!current) {
      return;
    }

    setQueuedCount(remaining.length);
    await handleCheckout(current, remaining);
  }

  function handleAddToCart(addon: AddonCatalogItemDto) {
    addItem({
      slug: addon.slug,
      name: addon.name,
      price: addon.price,
    });
    setBanner(`${addon.name} added to cart.`);
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Marketplace"
          description="Browse addons, select multiple items, or open details to learn more."
        />
        <Link href="/dashboard/billing">
          <Button type="button" variant="outline" size="sm">
            <ShoppingCart className="mr-2 h-4 w-4" />
            Cart & billing{cartCount > 0 ? ` (${cartCount})` : ''}
          </Button>
        </Link>
      </div>

      {banner && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          <p>{banner}</p>
          {queuedCount > 0 && (
            <Button
              type="button"
              size="sm"
              className="mt-3"
              disabled={checkout.isPending}
              onClick={() => void handleCheckoutNextInQueue()}
            >
              Checkout next ({queuedCount})
            </Button>
          )}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {enabledProviders.length > 1 && (
        <Card className="mb-6">
          <CardBody>
            <SearchableSelect
              options={providerOptions}
              value={selectedProvider}
              onChange={setSelectedProvider}
              placeholder="Select payment provider"
              searchPlaceholder="Search providers..."
            />
          </CardBody>
        </Card>
      )}

      <SelectionToolbar
        selectedCount={selectedSlugs.size}
        totalCount={eligibleAddons.length}
        allSelected={allSelected}
        onToggleAll={toggleSelectAll}
        onCheckoutSelected={() => void handleCheckoutSelected()}
        checkoutPending={checkout.isPending}
      />

      {catalogLoading && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {catalog?.map((addon) => {
          const tenantAddon = installedBySlug.get(addon.slug);
          const subscription = subscriptionBySlug.get(addon.slug);
          const isActiveForTenant = isAddonActiveForTenant(
            tenantAddon,
            subscription,
          );
          const activeLabel = getAddonActiveLabel(tenantAddon, subscription);
          const price = Number(addon.price);
          const isPaid = price > 0;
          const hasActiveSubscription = Boolean(
            subscription &&
              ['active', 'trialing'].includes(subscription.status),
          );
          const canCheckout = isAddonCheckoutEligible(
            addon,
            hasActiveSubscription,
          );
          const isSelected = selectedSlugs.has(addon.slug);
          const isCheckingOut =
            checkout.isPending && checkoutSlug === addon.slug;

          return (
            <div
              key={addon.id}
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
                    onChange={() => toggleSlug(addon.slug)}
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

              {isPaid &&
                hasActiveSubscription &&
                subscription?.currentPeriodEnd && (
                  <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                    Renews{' '}
                    {new Date(
                      subscription.currentPeriodEnd,
                    ).toLocaleDateString()}
                  </p>
                )}

              {(addon.dependencies ?? []).length > 0 && (
                <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                  Requires: {(addon.dependencies ?? []).join(', ')}
                </p>
              )}

              <div className="mt-auto flex flex-col gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setSelectedAddonSlug(addon.slug)}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  View details
                </Button>
                {canCheckout && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isCheckingOut || enabledProviders.length === 0}
                      onClick={() => void handleCheckout(addon.slug)}
                    >
                      {isCheckingOut ? 'Redirecting...' : 'Checkout'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => handleAddToCart(addon)}
                    >
                      Add to cart
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <AddonDetailModal
        addon={selectedAddon}
        catalog={catalog ?? []}
        tenantAddon={
          selectedAddon ? installedBySlug.get(selectedAddon.slug) : undefined
        }
        subscription={
          selectedAddon ? subscriptionBySlug.get(selectedAddon.slug) : undefined
        }
        open={Boolean(selectedAddon)}
        onClose={() => setSelectedAddonSlug(null)}
        onSelectAddon={setSelectedAddonSlug}
        selectedProvider={selectedProvider}
        enabledProvidersCount={enabledProviders.length}
        onError={setError}
        onBanner={setBanner}
      />
    </>
  );
}
