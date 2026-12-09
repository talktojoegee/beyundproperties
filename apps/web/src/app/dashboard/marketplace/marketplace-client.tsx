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
import { queueAddonTour } from '@saas/constants';
import { PageHeader } from '@saas/navigation';
import { useCartStore } from '@saas/stores';
import { AddonCatalogItemDto } from '@saas/types';
import { Button, Card, CardBody, Input, SearchableSelect } from '@saas/ui';
import { getApiClient } from '@saas/web-auth';
import { useQueryClient } from '@tanstack/react-query';
import { Search, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AddonCatalogCard } from '../../../components/marketplace/addon-catalog-card';
import { AddonDetailModal } from '../../../components/marketplace/addon-detail-modal';
import { AddonBillingTermDialog } from '../../../components/billing/addon-billing-term-dialog';
import {
  isAddonCheckoutEligible,
  SelectionToolbar,
} from '../../../components/marketplace/selection-toolbar';
import {
  getCheckoutQueue,
  startCheckoutQueue,
} from '../../../lib/checkout-queue';
import { completeBillingCheckout } from '../../../lib/billing-checkout';
import {
  getAddonCheckoutAction,
  findUnmetPaidDependency,
  formatPaidDependencyRequirement,
} from '../../../lib/marketplace-utils';
import {
  filterMarketplaceCatalog,
  filterMarketplaceByPricingTab,
  type MarketplacePricingTab,
} from '../../../lib/marketplace-catalog-utils';
import { AddonBillingTermMonths } from '@saas/constants';

export function MarketplaceClient() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const checkoutStatus = searchParams.get('checkout');
  const checkoutAddon = searchParams.get('addon');
  const initialSearch = searchParams.get('q') ?? '';

  const {
    data: catalog,
    isLoading: catalogLoading,
    error: catalogError,
  } = useMarketplaceCatalog();
  const { data: installed } = useInstalledAddons();
  const { data: subscriptions } = useSubscriptions();
  const { data: providers } = useBillingProviders();
  const installAddon = useInstallAddon();
  const checkout = useCheckout();
  const addItem = useCartStore((state) => state.addItem);
  const cartCount = useCartStore((state) => state.items.length);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [pricingTab, setPricingTab] = useState<MarketplacePricingTab>('free');
  const [selectedAddonSlug, setSelectedAddonSlug] = useState<string | null>(
    null,
  );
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
  const catalogBySlug = useMemo(
    () => new Map((catalog ?? []).map((item) => [item.slug, item])),
    [catalog],
  );

  const filteredCatalog = useMemo(
    () => filterMarketplaceCatalog(catalog ?? [], searchQuery),
    [catalog, searchQuery],
  );

  const tabCatalog = useMemo(
    () => filterMarketplaceByPricingTab(filteredCatalog, pricingTab),
    [filteredCatalog, pricingTab],
  );

  const freeCount = useMemo(
    () => filterMarketplaceByPricingTab(filteredCatalog, 'free').length,
    [filteredCatalog],
  );
  const premiumCount = useMemo(
    () => filterMarketplaceByPricingTab(filteredCatalog, 'premium').length,
    [filteredCatalog],
  );

  const selectedAddon =
    catalog?.find((item) => item.slug === selectedAddonSlug) ?? null;

  const eligibleAddons = useMemo(
    () =>
      tabCatalog.filter((addon) => {
        const subscription = subscriptionBySlug.get(addon.slug);
        const hasActiveSubscription = Boolean(
          subscription && ['active', 'trialing'].includes(subscription.status),
        );
        return isAddonCheckoutEligible(addon, hasActiveSubscription);
      }),
    [tabCatalog, subscriptionBySlug],
  );

  const allSelected =
    eligibleAddons.length > 0 &&
    eligibleAddons.every((addon) => selectedSlugs.has(addon.slug));

  useEffect(() => {
    setQueuedCount(getCheckoutQueue().length);
  }, [checkoutStatus, banner]);

  useEffect(() => {
    if (checkoutStatus || !checkoutAddon) {
      return;
    }
    setSelectedAddonSlug(checkoutAddon);
    const item = catalogBySlug.get(checkoutAddon);
    if (item) {
      setPricingTab(Number(item.price) > 0 ? 'premium' : 'free');
    }
  }, [checkoutStatus, checkoutAddon, catalogBySlug]);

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
          queueAddonTour(checkoutAddon);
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

  async function handleCheckout(
    slug: string,
    queueRemaining: string[] = [],
    termMonths: AddonBillingTermMonths = 1,
  ) {
    if (enabledProviders.length === 0) {
      setError('No payment provider is configured.');
      return;
    }

    const catalogItem = catalogBySlug.get(slug);
    if (catalogItem) {
      const unmet = findUnmetPaidDependency(
        catalogItem,
        catalogBySlug,
        installedBySlug,
        subscriptionBySlug,
      );
      if (unmet) {
        setError(formatPaidDependencyRequirement(catalogItem.name, unmet.name));
        return;
      }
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

      const session = await checkout.mutateAsync({
        addonSlug: slug,
        termMonths,
        ...(selectedProvider
          ? { provider: selectedProvider as 'stripe' | 'paystack' }
          : {}),
        successUrl: `${window.location.origin}/dashboard/marketplace?checkout=success&addon=${slug}`,
        cancelUrl: `${window.location.origin}/dashboard/marketplace?checkout=cancelled&addon=${slug}`,
      });

      await completeBillingCheckout(session, {
        addonSlug: slug,
        onSuccess: async (addonSlug) => {
          await queryClient.refetchQueries({ queryKey: ['marketplace'] });
          await queryClient.refetchQueries({ queryKey: ['billing'] });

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

  function handleAddToCart(addon: AddonCatalogItemDto) {
    addItem({
      slug: addon.slug,
      name: addon.name,
      price: addon.price,
    });
    setBanner(`${addon.name} added to cart.`);
  }

  function renderAddonGrid(addons: AddonCatalogItemDto[]) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {addons.map((addon) => (
          <AddonCatalogCard
            key={addon.id}
            addon={addon}
            tenantAddon={installedBySlug.get(addon.slug)}
            subscription={subscriptionBySlug.get(addon.slug)}
            catalogBySlug={catalogBySlug}
            installedBySlug={installedBySlug}
            subscriptionBySlug={subscriptionBySlug}
            isSelected={selectedSlugs.has(addon.slug)}
            isCheckingOut={checkoutSlug === addon.slug}
            enabledProvidersCount={enabledProviders.length}
            onToggleSelect={() => toggleSlug(addon.slug)}
            onViewDetails={() => setSelectedAddonSlug(addon.slug)}
            onCheckout={() =>
              setTermRequest({ slug: addon.slug, queueRemaining: [] })
            }
            onAddToCart={() => handleAddToCart(addon)}
            onError={setError}
            onBanner={setBanner}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Marketplace"
          description="Install addons like WordPress plugins — activate to show in the sidebar, deactivate to hide without uninstalling."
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

      {catalogError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {catalogError instanceof ApiError
            ? catalogError.message
            : 'Failed to load marketplace addons.'}
        </div>
      )}

      <Card className="mb-6">
        <CardBody>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search addons by name, slug, or description..."
              className="pl-9"
              aria-label="Search marketplace addons"
            />
          </div>
          {catalog && catalog.length > 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredCatalog.length} of {catalog.length} addons
            </p>
          ) : null}
        </CardBody>
      </Card>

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

      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'free' as const, label: `Free addons (${freeCount})` },
            {
              id: 'premium' as const,
              label: `Premium addons (${premiumCount})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPricingTab(tab.id)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              pricingTab === tab.id
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/50 dark:bg-brand-950 dark:text-brand-200'
                : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {catalogLoading && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      )}

      {!catalogLoading && filteredCatalog.length === 0 ? (
        <Card>
          <CardBody className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No addons match &ldquo;{searchQuery.trim()}&rdquo;. Try another
            search term.
          </CardBody>
        </Card>
      ) : null}

      {!catalogLoading &&
      filteredCatalog.length > 0 &&
      tabCatalog.length === 0 ? (
        <Card>
          <CardBody className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No {pricingTab === 'free' ? 'free' : 'premium'} addons match
            {searchQuery.trim() ? ` “${searchQuery.trim()}”` : ''}. Try the
            other tab or adjust your search.
          </CardBody>
        </Card>
      ) : null}

      {!catalogLoading && tabCatalog.length > 0
        ? renderAddonGrid(tabCatalog)
        : null}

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

      <AddonDetailModal
        addon={selectedAddon}
        catalog={catalog ?? []}
        tenantAddon={
          selectedAddon ? installedBySlug.get(selectedAddon.slug) : undefined
        }
        subscription={
          selectedAddon ? subscriptionBySlug.get(selectedAddon.slug) : undefined
        }
        installedBySlug={installedBySlug}
        subscriptionBySlug={subscriptionBySlug}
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
