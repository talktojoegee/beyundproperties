'use client';

import {
  useActivateAddon,
  useBillingProviders,
  useCheckout,
  useDeactivateAddon,
  useInstallAddon,
  useInstalledAddons,
  useMarketplaceCatalog,
  useSubscriptions,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { queueAddonTour } from '@saas/constants';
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
  cn,
} from '@saas/ui';
import { getApiClient } from '@saas/web-auth';
import { ShoppingCart, Trash2, PowerOff } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getAddonDashboardHref } from '../../../lib/addon-dashboard-routes';
import { AddonBillingTermMonths } from '@saas/constants';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SelectionToolbar } from '../../../components/marketplace/selection-toolbar';
import { AddonBillingTermDialog } from '../../../components/billing/addon-billing-term-dialog';
import {
  formatAddonDate,
  getAddonBillingPeriod,
  getAddonBillingPresentation,
  getAddonCheckoutAction,
  getAddonCheckoutActionLabel,
  type AddonBillingBadgeTone,
  isAddonAccessLapsed,
  isAddonActiveForTenant,
} from '../../../lib/marketplace-utils';
import {
  getCheckoutQueue,
  startCheckoutQueue,
} from '../../../lib/checkout-queue';
import { completeBillingCheckout } from '../../../lib/billing-checkout';

type ManagedAddon = {
  addonSlug: string;
  addonName: string;
  tenantAddon: TenantAddonDto;
  subscription?: AddonSubscriptionDto;
  catalogPrice: number;
  billingInterval: 'month' | 'year';
  trialDays?: number;
  annualDiscountType?: 'rate' | 'fixed';
  annualDiscount?: number;
  isFree: boolean;
};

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
  const deactivateAddon = useDeactivateAddon();
  const checkout = useCheckout();

  const cartItems = useCartStore((state) => state.items);
  const removeFromCart = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);

  const [selectedSlugs, setSelectedSlugs] = useState<Set<string>>(new Set());
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkoutSlug, setCheckoutSlug] = useState<string | null>(null);
  const [queuedCount, setQueuedCount] = useState(0);
  const [termRequest, setTermRequest] = useState<{
    slug: string;
    queueRemaining: string[];
  } | null>(null);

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
          billingInterval: catalogItem?.billingInterval ?? 'month',
          trialDays: catalogItem?.trialDays,
          annualDiscountType: catalogItem?.annualDiscountType,
          annualDiscount: catalogItem?.annualDiscount,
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
    const preventContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    document.addEventListener('contextmenu', preventContextMenu);
    return () =>
      document.removeEventListener('contextmenu', preventContextMenu);
  }, []);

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
          queueAddonTour(checkoutAddon);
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

  useEffect(() => {
    if (checkoutStatus || !checkoutAddon || managedAddons.length === 0) {
      return;
    }

    const item = managedAddons.find(
      (addon) => addon.addonSlug === checkoutAddon,
    );
    if (!item || isAddonActiveForTenant(item.tenantAddon, item.subscription)) {
      return;
    }

    if (!isAddonAccessLapsed(item.tenantAddon, item.subscription)) {
      return;
    }

    setBanner(
      `Your ${item.addonName} subscription has expired. Renew it below to restore access.`,
    );
    window.requestAnimationFrame(() => {
      document
        .getElementById(`billing-addon-${checkoutAddon}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [checkoutStatus, checkoutAddon, managedAddons]);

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

  async function handleCheckout(
    slug: string,
    queueRemaining: string[] = [],
    termMonths: AddonBillingTermMonths = 1,
  ) {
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

      const session = await checkout.mutateAsync({
        addonSlug: slug,
        termMonths,
        ...(selectedProvider
          ? { provider: selectedProvider as 'stripe' | 'paystack' }
          : {}),
        successUrl: `${window.location.origin}/dashboard/billing?checkout=success&addon=${slug}`,
        cancelUrl: `${window.location.origin}/dashboard/billing?checkout=cancelled&addon=${slug}`,
      });

      await completeBillingCheckout(session, {
        addonSlug: slug,
        onSuccess: async (addonSlug) => {
          queueAddonTour(addonSlug);
          await queryClient.refetchQueries({ queryKey: ['marketplace'] });
          await queryClient.refetchQueries({ queryKey: ['billing'] });

          removeFromCart(addonSlug);
          setSelectedSlugs((current) => {
            const next = new Set(current);
            next.delete(addonSlug);
            return next;
          });
          const remaining = getCheckoutQueue().length;
          setQueuedCount(remaining);
          setBanner(
            remaining > 0
              ? `${addonSlug} is active. ${remaining} more in checkout queue.`
              : `${addonSlug} is active.`,
          );
        },
        onCancel: () => setBanner('Checkout was cancelled.'),
        onError: (message) => setError(message),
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
    setTermRequest({ slug: current, queueRemaining: remaining });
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
    setTermRequest({ slug: current, queueRemaining: remaining });
  }

  async function handleRenew(slug: string) {
    setTermRequest({ slug, queueRemaining: [] });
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

  async function handleDeactivate(slug: string, name: string) {
    setError(null);
    try {
      await deactivateAddon.mutateAsync(slug);
      setBanner(
        `${name} deactivated. It is hidden from the sidebar until you activate it again.`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Deactivation failed.');
    }
  }

  function renderAddonDates(item: ManagedAddon) {
    const period = getAddonBillingPeriod(item.tenantAddon, item.subscription, {
      isPaid: !item.isFree,
    });
    if (!period) {
      return null;
    }

    const started = formatAddonDate(period.startedAt);
    const ended = formatAddonDate(period.endsAt);

    return (
      <dl className="mt-2 grid gap-1 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2 sm:gap-x-6">
        {started ? (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              Started
            </dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {started}
            </dd>
          </div>
        ) : null}
        {ended && period.endedLabel ? (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              {period.endedLabel}
            </dt>
            <dd className="font-medium text-slate-900 dark:text-slate-100">
              {ended}
            </dd>
          </div>
        ) : null}
      </dl>
    );
  }

  function addonDashboardHref(slug: string) {
    return getAddonDashboardHref(slug);
  }

  function mapBillingBadgeTone(
    tone: AddonBillingBadgeTone,
  ): 'gray' | 'green' | 'red' | 'amber' | 'brand' {
    if (tone === 'slate') {
      return 'gray';
    }
    if (tone === 'rose') {
      return 'red';
    }
    return tone;
  }

  return (
    <div className="select-none">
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
                const isCheckingOut = checkoutSlug === item.slug;
                const catalogItem = catalog?.find(
                  (entry) => entry.slug === item.slug,
                );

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
                          <CurrencyDisplay
                            amount={Number(catalogItem?.price ?? item.price)}
                            suffix="/mo"
                          />
                        </p>
                      </div>
                    </label>
                    <div className="flex gap-2 sm:shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isCheckingOut}
                        onClick={() =>
                          setTermRequest({
                            slug: item.slug,
                            queueRemaining: [],
                          })
                        }
                      >
                        {isCheckingOut ? 'Opening payment…' : 'Checkout'}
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
              const billing = getAddonBillingPresentation(
                item.tenantAddon,
                sub,
                { isFree: item.isFree, addonSlug: item.addonSlug },
              );
              const isFocused =
                !checkoutStatus && checkoutAddon === item.addonSlug;

              return (
                <div
                  id={`billing-addon-${item.addonSlug}`}
                  key={item.tenantAddon.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between',
                    isFocused
                      ? 'border-amber-400 ring-2 ring-amber-200 dark:border-amber-500 dark:ring-amber-900'
                      : 'border-slate-200 dark:border-slate-800',
                  )}
                >
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.addonName}
                      </p>
                      <Badge
                        tone={mapBillingBadgeTone(billing.accessTone)}
                        className="capitalize"
                      >
                        {billing.accessLabel}
                      </Badge>
                      {billing.planBadge ? (
                        <Badge
                          tone={mapBillingBadgeTone(billing.planBadge.tone)}
                        >
                          {billing.planBadge.label}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {billing.description}
                    </p>
                    {renderAddonDates(item)}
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
                    {billing.showOpen ? (
                      <Link href={addonDashboardHref(item.addonSlug)}>
                        <Button type="button" size="sm" variant="outline">
                          Open
                        </Button>
                      </Link>
                    ) : null}
                    {billing.showActivate ? (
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
                    ) : null}
                    {billing.showDeactivate ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={deactivateAddon.isPending}
                        onClick={() =>
                          void handleDeactivate(item.addonSlug, item.addonName)
                        }
                      >
                        <PowerOff className="mr-2 h-4 w-4" />
                        Deactivate
                      </Button>
                    ) : null}
                    {billing.showCheckout ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={checkoutSlug === item.addonSlug}
                        onClick={() => void handleRenew(item.addonSlug)}
                      >
                        {checkoutSlug === item.addonSlug
                          ? 'Opening payment…'
                          : getAddonCheckoutActionLabel(billing.checkoutAction)}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>
      <AddonBillingTermDialog
        open={Boolean(termRequest)}
        addon={
          termRequest
            ? (catalog?.find((item) => item.slug === termRequest.slug) ?? null)
            : null
        }
        action={getAddonCheckoutAction(
          termRequest ? installedBySlug.get(termRequest.slug) : undefined,
          termRequest ? subscriptionBySlug.get(termRequest.slug) : undefined,
        )}
        currentPeriodEnd={
          termRequest
            ? (installedBySlug.get(termRequest.slug)?.currentPeriodEnd ??
              subscriptionBySlug.get(termRequest.slug)?.currentPeriodEnd)
            : null
        }
        confirming={checkoutSlug === termRequest?.slug}
        onClose={() => setTermRequest(null)}
        onConfirm={(termMonths) => {
          const request = termRequest;
          setTermRequest(null);
          if (request) {
            void handleCheckout(
              request.slug,
              request.queueRemaining,
              termMonths,
            );
          }
        }}
      />
    </div>
  );
}
