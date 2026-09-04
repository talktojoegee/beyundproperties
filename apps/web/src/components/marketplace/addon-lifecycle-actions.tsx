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
  getAddonLifecycleState,
  getAddonLifecycleLabel,
} from '../../lib/marketplace-utils';

export function AddonLifecycleActions({
  addon,
  tenantAddon,
  subscription,
  isPaid,
  offersTrial,
  enabledProvidersCount,
  isCheckingOut,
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

  async function handleInstall() {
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
    try {
      await activateAddon.mutateAsync(addon.slug);
      onBanner(`${addon.name} activated — it will appear in your sidebar.`);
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
                variant="outline"
                disabled={busy || enabledProvidersCount === 0}
                onClick={onCheckout}
              >
                Subscribe
              </Button>
            ) : null}
          </>
        ) : null}
        {lifecycle === 'installed_inactive' ? (
          <>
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
            {isPaid && onCheckout ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || enabledProvidersCount === 0}
                onClick={onCheckout}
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
