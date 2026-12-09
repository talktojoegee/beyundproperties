'use client';

import {
  useActivateAddon,
  useDeactivateAddon,
  useInstallAddon,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { CORE_ADDON_SLUGS, getAddonNavPlacementLabel } from '@saas/constants';
import {
  AddonCatalogItemDto,
  AddonSubscriptionDto,
  TenantAddonDto,
} from '@saas/types';
import { Button } from '@saas/ui';
import { Loader2, Power, PowerOff, Download } from 'lucide-react';
import {
  formatPaidDependencyRequirement,
  getAddonLifecycleState,
  getAddonLifecycleLabel,
  hasActiveAddonSubscription,
} from '../../lib/marketplace-utils';

export function AddonLifecycleActions({
  addon,
  tenantAddon,
  subscription,
  isPaid,
  offersTrial,
  enabledProvidersCount,
  isCheckingOut,
  unmetPaidDependency,
  onCheckout,
  onError,
  onBanner,
  compact = false,
}: {
  addon: AddonCatalogItemDto;
  tenantAddon?: TenantAddonDto;
  subscription?: AddonSubscriptionDto;
  isPaid: boolean;
  offersTrial: boolean;
  enabledProvidersCount: number;
  isCheckingOut?: boolean;
  unmetPaidDependency?: { slug: string; name: string } | null;
  onCheckout?: () => void;
  onError: (message: string) => void;
  onBanner: (message: string) => void;
  compact?: boolean;
}) {
  const installAddon = useInstallAddon();
  const activateAddon = useActivateAddon();
  const deactivateAddon = useDeactivateAddon();

  const lifecycle = getAddonLifecycleState(tenantAddon, subscription);
  const isCore = CORE_ADDON_SLUGS.includes(
    addon.slug as (typeof CORE_ADDON_SLUGS)[number],
  );
  const placement = getAddonNavPlacementLabel(addon.slug);
  const busy =
    installAddon.isPending ||
    activateAddon.isPending ||
    deactivateAddon.isPending ||
    isCheckingOut;
  const dependencyBlocked = Boolean(unmetPaidDependency);
  const dependencyMessage = unmetPaidDependency
    ? formatPaidDependencyRequirement(addon.name, unmetPaidDependency.name)
    : null;
  const trialEndsAt = tenantAddon?.trialEndsAt
    ? new Date(tenantAddon.trialEndsAt)
    : null;
  const trialStillValid = Boolean(
    trialEndsAt &&
      !Number.isNaN(trialEndsAt.getTime()) &&
      trialEndsAt.getTime() > Date.now(),
  );
  const canActivateWithoutPayment =
    !isPaid || hasActiveAddonSubscription(subscription) || trialStillValid;
  const requiresSubscribeToActivate =
    isPaid && lifecycle === 'installed_inactive' && !canActivateWithoutPayment;
  const payFirstNotice = requiresSubscribeToActivate
    ? offersTrial
      ? `Your trial for ${addon.name} has ended. Subscribe to reactivate it.`
      : `${addon.name} does not include a free trial. Subscribe to activate it.`
    : null;

  function notifyDependencyRequirement() {
    if (dependencyMessage) {
      onError(dependencyMessage);
    }
  }

  async function handleInstall() {
    if (dependencyBlocked) {
      notifyDependencyRequirement();
      return;
    }
    try {
      await installAddon.mutateAsync(addon.slug);
      onBanner(
        isPaid
          ? offersTrial
            ? `${addon.name} installed. Start your trial or subscribe to activate.`
            : `${addon.name} installed. Complete payment to activate.`
          : `${addon.name} installed. Click Activate to show it in your sidebar.`,
      );
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Install failed.');
    }
  }

  async function handleActivate() {
    if (dependencyBlocked) {
      notifyDependencyRequirement();
      return;
    }
    if (requiresSubscribeToActivate) {
      onError(
        payFirstNotice ??
          `${addon.name} requires an active subscription before it can be activated.`,
      );
      return;
    }
    try {
      await activateAddon.mutateAsync(addon.slug);
      onBanner(
        placement
          ? `${addon.name} activated — in the sidebar, open Properties → ${placement.split(' → ').pop()?.trim() ?? addon.name}.`
          : `${addon.name} activated — it will appear in your sidebar.`,
      );
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Activation failed.');
    }
  }

  async function handleDeactivate() {
    try {
      await deactivateAddon.mutateAsync(addon.slug);
      onBanner(
        `${addon.name} deactivated. It is hidden from the sidebar until you activate it again.`,
      );
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Deactivation failed.');
    }
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {placement ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Sidebar placement: <span className="font-medium">{placement}</span>
        </p>
      ) : null}
      {dependencyMessage ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {dependencyMessage}
        </div>
      ) : null}
      {payFirstNotice && !dependencyMessage ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {payFirstNotice}
        </div>
      ) : null}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Status:{' '}
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {getAddonLifecycleLabel(lifecycle)}
        </span>
      </p>
      <div className={`flex flex-wrap gap-2 ${compact ? '' : 'pt-1'}`}>
        {lifecycle === 'not_installed' ? (
          <>
            <Button
              type="button"
              size="sm"
              variant={isPaid && !offersTrial ? 'outline' : undefined}
              disabled={busy}
              onClick={() => void handleInstall()}
            >
              {installAddon.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              {offersTrial ? 'Install & trial' : 'Install'}
            </Button>
            {isPaid && onCheckout ? (
              <Button
                type="button"
                size="sm"
                variant={offersTrial ? 'outline' : undefined}
                disabled={busy || enabledProvidersCount === 0}
                onClick={() => {
                  if (dependencyBlocked) {
                    notifyDependencyRequirement();
                    return;
                  }
                  onCheckout();
                }}
              >
                Subscribe
              </Button>
            ) : null}
          </>
        ) : null}
        {lifecycle === 'installed_inactive' ? (
          <>
            {canActivateWithoutPayment ? (
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => void handleActivate()}
              >
                {activateAddon.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Power className="mr-2 h-4 w-4" />
                )}
                Activate
              </Button>
            ) : null}
            {isPaid && onCheckout ? (
              <Button
                type="button"
                size="sm"
                variant={canActivateWithoutPayment ? 'outline' : undefined}
                disabled={busy || enabledProvidersCount === 0}
                onClick={() => {
                  if (dependencyBlocked) {
                    notifyDependencyRequirement();
                    return;
                  }
                  onCheckout();
                }}
              >
                {isCheckingOut ? 'Opening payment…' : 'Subscribe to activate'}
              </Button>
            ) : null}
          </>
        ) : null}
        {lifecycle === 'active' && !isCore ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void handleDeactivate()}
          >
            {deactivateAddon.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <PowerOff className="mr-2 h-4 w-4" />
            )}
            Deactivate
          </Button>
        ) : null}
      </div>
    </div>
  );
}
