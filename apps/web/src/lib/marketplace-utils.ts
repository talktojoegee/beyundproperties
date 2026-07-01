import { READABLE_ADDON_STATUSES } from '@saas/constants';
import { AddonSubscriptionDto, TenantAddonDto } from '@saas/types';

export function isAddonActiveForTenant(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): boolean {
  if (tenantAddon && READABLE_ADDON_STATUSES.has(tenantAddon.status)) {
    return true;
  }

  if (subscription && ['active', 'trialing'].includes(subscription.status)) {
    return true;
  }

  return false;
}

export function getAddonActiveLabel(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): string {
  if (subscription && ['active', 'trialing'].includes(subscription.status)) {
    return subscription.status === 'trialing'
      ? 'Subscribed · trial'
      : 'Subscribed';
  }

  if (tenantAddon) {
    switch (tenantAddon.status) {
      case 'active':
        return 'Active';
      case 'trial':
        return 'Trial';
      case 'grace':
        return 'Grace period';
      case 'readonly':
        return 'Read-only';
      default:
        return tenantAddon.status;
    }
  }

  return 'Installed';
}
