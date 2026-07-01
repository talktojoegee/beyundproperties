'use client';

import {
  useActivateAddon,
  useBillingProviders,
  useCancelSubscription,
  useCheckout,
  useInstallAddon,
  useInstalledAddons,
  useMarketplaceCatalog,
  useSubscriptions,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import { useCartStore } from '@saas/stores';
import { AddonSubscriptionDto, TenantAddonDto } from '@saas/types';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  CurrencyDisplay,
  SearchableSelect,
} from '@saas/ui';
import { getApiClient } from '@saas/web-auth';
import { ShoppingCart, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getAddonDashboardHref } from '../../../lib/addon-dashboard-routes';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SelectionToolbar } from '../../../components/marketplace/selection-toolbar';
import {
  getAddonActiveLabel,
  isAddonActiveForTenant,
} from '../../../lib/marketplace-utils';
import {
  getCheckoutQueue,
  startCheckoutQueue,
} from '../../../lib/checkout-queue';

type ManagedAddon = {
  addonSlug: string;
  addonName: string;
  tenantAddon: TenantAddonDto;
  subscription?: AddonSubscriptionDto;
  catalogPrice: number;
  isFree: boolean;
};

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

export function BillingClient() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const checkoutStatus = searchParams.get('checkout');
  const checkoutAddon = searchParams.get('addon');

  const { data: catalog } = useMarketplaceCatalog();
  const { data: installed, isLoading: installedLoading } = useInstalledAddons();
  const { data: subscriptions, isLoading: subscriptionsLoading } =
    useSubscriptions();
  const { data: providers } = useBillingProviders();
  const installAddon = useInstallAddon();
  const activateAddon = useActivateAddon();
  const checkout = useCheckout();
  const cancelSubscription = useCancelSubscription();

  const cartItems = useCartStore((state) => state.items);
  const removeFromCart = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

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

  const managedAddons = useMemo<ManagedAddon[]>(() => {
    return (installed ?? [])
      .map((tenantAddon) => {
        const catalogItem = catalog?.find(
          (item) => item.slug === tenantAddon.addonSlug,
        );
        const catalogPrice = Number(catalogItem?.price ?? 0);

        return {
          addonSlug: tenantAddon.addonSlug,
          addonName: tenantAddon.addonName,
          tenantAddon,
          subscription: subscriptionBySlug.get(tenantAddon.addonSlug),
          catalogPrice,
          isFree: catalogPrice <= 0,
        };
      })
      .sort((left, right) => left.addonName.localeCompare(right.addonName));
  }, [installed, catalog, subscriptionBySlug]);

  const subscriptionsLoadingState = installedLoading || subscriptionsLoading;

  const allSelected =
    cartItems.length > 0 &&
    cartItems.every((item) => selectedSlugs.has(item.slug));

  useEffect(() => {
    setQueuedCount(getCheckoutQueue().length);
  }, [checkoutStatus, banner, cartItems.length]);

  useEffect(() => {
    if (!selectedProvider && enabledProviders.length > 0) {
      setSelectedProvider(enabledProviders[0].provider);
    }
  }, [enabledProviders, selectedProvider]);

  useEffect(() => {
    if (checkoutStatus !== 'success' || !checkoutAddon) {
      return;
    }

    let cancelled = false;

    void (async () => {
      setBanner(`Checkout completed for ${checkoutAddon}. Activating...`);

      for (let attempt = 0; attempt < 8 && !cancelled; attempt += 1) {
        try {
          await getApiClient().post(
            `/billing/subscriptions/${checkoutAddon}/sync`,
          );
        } catch {
          // Retry until payment is confirmed.
        }

        await queryClient.refetchQueries({ queryKey: ['marketplace'] });
        await queryClient.refetchQueries({ queryKey: ['billing'] });

        const latestInstalled = queryClient.getQueryData<TenantAddonDto[]>([
          'marketplace',
          'installed',
        ]);
        const tenantAddon = latestInstalled?.find(
          (item) => item.addonSlug === checkoutAddon,
        );

        if (tenantAddon?.status === 'active') {
          removeFromCart(checkoutAddon);
          setSelectedSlugs((current) => {
            const next = new Set(current);
            next.delete(checkoutAddon);
            return next;
          });
          const remaining = getCheckoutQueue().length;
          setQueuedCount(remaining);
          setBanner(
            remaining > 0
              ? `${checkoutAddon} is active. ${remaining} more in checkout queue.`
              : `${checkoutAddon} is active.`,
          );
          break;
        }

        await new Promise((resolve) => window.setTimeout(resolve, 1500));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [checkoutStatus, checkoutAddon, queryClient, removeFromCart]);

  useEffect(() => {
    if (checkoutStatus === 'cancelled') {
      setBanner('Checkout was cancelled.');
    }
  }, [checkoutStatus]);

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
    setSelectedSlugs(new Set(cartItems.map((item) => item.slug)));
  }

  async function handleCheckout(slug: string, queueRemaining: string[] = []) {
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
        successUrl: `${window.location.origin}/dashboard/billing?checkout=success&addon=${slug}`,
        cancelUrl: `${window.location.origin}/dashboard/billing?checkout=cancelled&addon=${slug}`,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Checkout failed.');
    } finally {
      setCheckoutSlug(null);
    }
  }

  async function handleCheckoutSelected() {
    const slugs = cartItems
      .map((item) => item.slug)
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

  async function handleCancel(slug: string) {
    setError(null);
    try {
      await cancelSubscription.mutateAsync(slug);
      setBanner(`Subscription cancelled for ${slug}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cancellation failed.');
    }
  }

  async function handleRenew(slug: string) {
    await handleCheckout(slug);
  }

  async function handleActivate(slug: string, name: string) {
    setError(null);
    try {
      await activateAddon.mutateAsync(slug);
      setBanner(`${name} is active.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Activation failed.');
    }
  }

  function renderAddonDates(item: ManagedAddon) {
    const parts: string[] = [];
    const installedAt = formatDate(item.tenantAddon.installedAt);
    const trialEndsAt = formatDate(item.tenantAddon.trialEndsAt);
    const graceEndsAt = formatDate(item.tenantAddon.graceEndsAt);
    const renews = formatDate(item.subscription?.currentPeriodEnd);

    if (installedAt) {
      parts.push(`Installed ${installedAt}`);
    }
    if (trialEndsAt && item.tenantAddon.status === 'trial') {
      parts.push(`Trial ends ${trialEndsAt}`);
    }
    if (graceEndsAt && item.tenantAddon.status === 'grace') {
      parts.push(`Grace ends ${graceEndsAt}`);
    }
    if (renews && item.subscription) {
      parts.push(
        item.subscription.cancelAtPeriodEnd
          ? `Ends ${renews}`
          : `Renews ${renews}`,
      );
    }

    return parts.join(' · ');
  }

  function addonDashboardHref(slug: string) {
    return getAddonDashboardHref(slug);
  }

  return (
    <>
      <PageHeader
        title="Billing"
        description="Manage addon subscriptions, renewals, and your checkout cart."
      />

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
          <CardHeader title="Payment provider" />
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

      <Card className="mb-6">
        <CardHeader
          title="Cart"
          description="Select addons to checkout in bulk, or checkout individually"
        />
        <CardBody className="space-y-3">
          {cartItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <ShoppingCart className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your cart is empty.{' '}
                <Link
                  href="/dashboard/marketplace"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Browse marketplace
                </Link>
              </p>
            </div>
          ) : (
            <>
              <SelectionToolbar
                selectedCount={
                  cartItems.filter((item) => selectedSlugs.has(item.slug))
                    .length
                }
                totalCount={cartItems.length}
                allSelected={allSelected}
                onToggleAll={toggleSelectAll}
                onCheckoutSelected={() => void handleCheckoutSelected()}
                checkoutPending={checkout.isPending}
                label="items"
              />

              {cartItems.map((item) => {
                const isCheckingOut =
                  checkout.isPending && checkoutSlug === item.slug;

                return (
                  <div
                    key={item.slug}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <Checkbox
                        checked={selectedSlugs.has(item.slug)}
                        onChange={() => toggleSlug(item.slug)}
                        aria-label={`Select ${item.name}`}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {item.name}
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          <CurrencyDisplay amount={item.price} suffix="/mo" />
                        </p>
                      </div>
                    </label>
                    <div className="flex gap-2 sm:shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isCheckingOut}
                        onClick={() => void handleCheckout(item.slug)}
                      >
                        {isCheckingOut ? 'Redirecting...' : 'Checkout'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          removeFromCart(item.slug);
                          setSelectedSlugs((current) => {
                            const next = new Set(current);
                            next.delete(item.slug);
                            return next;
                          });
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearCart();
                  setSelectedSlugs(new Set());
                }}
              >
                Clear cart
              </Button>
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Subscriptions"
          description="Installed addons, subscription status, renewals, and activation"
        />
        <CardBody className="space-y-3">
          {subscriptionsLoadingState ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Loading your addons…
            </p>
          ) : managedAddons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No addons installed yet.{' '}
                <Link
                  href="/dashboard/marketplace"
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Browse marketplace
                </Link>
              </p>
            </div>
          ) : (
            managedAddons.map((item) => {
              const sub = item.subscription;
              const canCancel =
                sub &&
                ['active', 'trialing'].includes(sub.status) &&
                !sub.cancelAtPeriodEnd;
              const needsPaidPlan =
                !item.isFree &&
                (!sub ||
                  sub.cancelAtPeriodEnd ||
                  [
                    'incomplete',
                    'canceled',
                    'cancelled',
                    'past_due',
                    'unpaid',
                  ].includes(sub.status));
              const activeLabel = getAddonActiveLabel(item.tenantAddon, sub);
              const isActive = isAddonActiveForTenant(item.tenantAddon, sub);

              return (
                <div
                  key={item.tenantAddon.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
                >
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.addonName}
                      </p>
                      <Badge
                        tone={isActive ? 'green' : 'amber'}
                        className="capitalize"
                      >
                        {activeLabel}
                      </Badge>
                      {sub ? (
                        <Badge className="capitalize">{sub.status}</Badge>
                      ) : item.isFree ? (
                        <Badge tone="brand">Free</Badge>
                      ) : (
                        <Badge tone="amber">Not subscribed</Badge>
                      )}
                    </div>
                    {sub ? (
                      <p className="text-sm capitalize text-slate-500 dark:text-slate-400">
                        {sub.provider}
                      </p>
                    ) : item.isFree ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Included at no cost
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Subscription required for paid billing
                      </p>
                    )}
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {renderAddonDates(item)}
                    </p>
                    {!item.isFree && (
                      <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                        <CurrencyDisplay
                          amount={item.catalogPrice}
                          suffix="/mo"
                        />
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isActive ? (
                      <Link href={addonDashboardHref(item.addonSlug)}>
                        <Button type="button" size="sm" variant="outline">
                          Open
                        </Button>
                      </Link>
                    ) : null}
                    {item.tenantAddon.status === 'trial' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={activateAddon.isPending}
                        onClick={() =>
                          void handleActivate(item.addonSlug, item.addonName)
                        }
                      >
                        Activate
                      </Button>
                    )}
                    {needsPaidPlan && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={
                          checkout.isPending && checkoutSlug === item.addonSlug
                        }
                        onClick={() => void handleRenew(item.addonSlug)}
                      >
                        {sub ? 'Renew' : 'Subscribe'}
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={cancelSubscription.isPending}
                        onClick={() => void handleCancel(item.addonSlug)}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>
    </>
  );
}
