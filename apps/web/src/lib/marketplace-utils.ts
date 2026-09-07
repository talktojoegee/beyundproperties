import {
  ADDON_TRIAL_DAYS,
  CORE_ADDON_SLUGS,
  isExpiredAddonEntitlement,
  isReadableAddonEntitlement,
  type AddonSlug,
} from '@saas/constants';
import {
  AddonCatalogItemDto,
  AddonSubscriptionDto,
  TenantAddonDto,
} from '@saas/types';

function entitlementOf(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
) {
  if (!tenantAddon) {
    return undefined;
  }

  return {
    ...tenantAddon,
    currentPeriodEnd:
      tenantAddon.currentPeriodEnd ?? subscription?.currentPeriodEnd ?? null,
  };
}

export function hasActiveAddonSubscription(
  subscription?: AddonSubscriptionDto,
): boolean {
  return Boolean(
    subscription && ['active', 'trialing'].includes(subscription.status),
  );
}

/** User deactivated or free addon awaiting activation — not a billing lapse. */
export function isAddonManuallyInactive(tenantAddon?: TenantAddonDto): boolean {
  return tenantAddon?.status === 'suspended';
}

export function isAddonAccessLapsed(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): boolean {
  const entitlement = entitlementOf(tenantAddon, subscription);
  if (!entitlement) {
    return false;
  }

  if (isAddonManuallyInactive(tenantAddon)) {
    return false;
  }

  if (hasActiveAddonSubscription(subscription)) {
    return false;
  }

  return (
    entitlement.status === 'cancelled' ||
    (isExpiredAddonEntitlement(entitlement) &&
      entitlement.status !== 'suspended')
  );
}

export function isAddonActiveForTenant(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): boolean {
  const entitlement = entitlementOf(tenantAddon, subscription);
  return entitlement ? isReadableAddonEntitlement(entitlement) : false;
}

export function getAddonActiveLabel(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): string {
  const entitlement = entitlementOf(tenantAddon, subscription);
  if (!entitlement) {
    return 'Not installed';
  }

  if (isReadableAddonEntitlement(entitlement)) {
    const trialEnd = toDate(entitlement.trialEndsAt);
    const onUnpaidTrial =
      !hasActiveAddonSubscription(subscription) &&
      Boolean(trialEnd) &&
      (trialEnd?.getTime() ?? 0) > Date.now() &&
      (entitlement.status === 'trial' || entitlement.status === 'active');

    if (onUnpaidTrial) {
      return 'Trial';
    }

    switch (entitlement.status) {
      case 'active':
        return 'Active';
      case 'trial':
        return 'Trial';
      case 'grace':
        return 'Grace period';
      case 'readonly':
        return 'Read-only';
      default:
        return entitlement.status;
    }
  }

  if (isAddonManuallyInactive(tenantAddon)) {
    return hasActiveAddonSubscription(subscription)
      ? 'Deactivated'
      : 'Inactive';
  }

  if (isAddonAccessLapsed(tenantAddon, subscription)) {
    return 'Expired';
  }

  if (hasActiveAddonSubscription(subscription)) {
    return 'Subscribed';
  }

  return 'Installed';
}

function toDate(value?: Date | string | null): Date | null {
  if (!value) {
    return null;
  }
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatAddonDate(value?: Date | string | null): string | null {
  const parsed = toDate(value);
  if (!parsed) {
    return null;
  }
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function addCalendarMonths(from: Date, months: number): Date {
  const result = new Date(from.getTime());
  const day = result.getDate();
  result.setMonth(result.getMonth() + months);
  if (result.getDate() < day) {
    result.setDate(0);
  }
  return result;
}

function fallbackTrialEndFromInstall(installedAt?: string | null): Date | null {
  const installed = toDate(installedAt);
  if (!installed) {
    return null;
  }
  installed.setDate(installed.getDate() + ADDON_TRIAL_DAYS);
  return installed;
}

export type AddonPeriodEndKind =
  | 'renews'
  | 'expires'
  | 'trial'
  | 'expired'
  | 'due';

export interface AddonBillingPeriod {
  startedAt: Date | null;
  endsAt: Date | null;
  endKind: AddonPeriodEndKind | null;
  startedLabel: string;
  endedLabel: string | null;
  rangeLabel: string | null;
  caption: string | null;
}

function endKindLabel(kind: AddonPeriodEndKind): string {
  switch (kind) {
    case 'renews':
      return 'Renews';
    case 'expires':
      return 'Expires';
    case 'trial':
      return 'Trial ends';
    case 'expired':
      return 'Expired';
    case 'due':
      return 'Due';
  }
}

/** Start and end/due dates for an addon subscription period. */
export function getAddonBillingPeriod(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
  options?: { isPaid?: boolean },
): AddonBillingPeriod | null {
  const entitlement = entitlementOf(tenantAddon, subscription);
  const isPaid = options?.isPaid ?? false;
  const lapsed = entitlement
    ? isAddonAccessLapsed(tenantAddon, subscription)
    : false;
  const readable = entitlement
    ? isReadableAddonEntitlement(entitlement)
    : false;
  const status = entitlement?.status;
  const paidSubscription = hasActiveAddonSubscription(subscription);
  const manuallyInactive = isAddonManuallyInactive(tenantAddon);

  const startedAt =
    toDate(tenantAddon?.activatedAt) ??
    toDate(tenantAddon?.installedAt) ??
    null;

  let endsAt: Date | null = null;
  let endKind: AddonPeriodEndKind | null = null;

  const trialEndsAt = toDate(entitlement?.trialEndsAt);
  // Activate sets status to `active` while trialEndsAt remains until payment.
  const unpaidTrialWindow =
    !paidSubscription &&
    Boolean(trialEndsAt) &&
    (status === 'trial' ||
      status === 'active' ||
      manuallyInactive ||
      (readable && isPaid));

  if (lapsed) {
    endsAt =
      toDate(entitlement?.currentPeriodEnd) ??
      toDate(entitlement?.graceEndsAt) ??
      trialEndsAt;
    endKind = endsAt ? 'expired' : null;
  } else if (unpaidTrialWindow || status === 'trial') {
    endsAt =
      trialEndsAt ?? fallbackTrialEndFromInstall(tenantAddon?.installedAt);
    endKind = endsAt ? 'trial' : null;
  } else if (status === 'grace' || status === 'readonly') {
    endsAt =
      toDate(entitlement?.graceEndsAt) ?? toDate(entitlement?.currentPeriodEnd);
    endKind = endsAt ? 'due' : null;
  } else if (readable || manuallyInactive || paidSubscription) {
    endsAt = toDate(entitlement?.currentPeriodEnd);
    if (!endsAt && paidSubscription && tenantAddon?.activatedAt) {
      endsAt = addCalendarMonths(new Date(tenantAddon.activatedAt), 1);
    }
    if (!endsAt) {
      endsAt = toDate(subscription?.currentPeriodEnd);
    }
    // Last resort: still on catalog trial with no paid period.
    if (!endsAt && trialEndsAt && !paidSubscription) {
      endsAt = trialEndsAt;
      endKind = 'trial';
    } else {
      endKind = endsAt
        ? subscription?.cancelAtPeriodEnd
          ? 'expires'
          : paidSubscription
            ? 'renews'
            : 'expires'
        : null;
    }
  } else if (subscription?.currentPeriodEnd) {
    endsAt = toDate(subscription.currentPeriodEnd);
    endKind = subscription.cancelAtPeriodEnd ? 'expires' : 'renews';
  }

  if (!startedAt && !endsAt) {
    return null;
  }

  const startedText = formatAddonDate(startedAt);
  const endedText = formatAddonDate(endsAt);
  const endedLabel = endKind ? endKindLabel(endKind) : null;
  const rangeLabel =
    startedText && endedText ? `${startedText} – ${endedText}` : null;
  const caption =
    startedText && endedLabel && endedText
      ? `Started ${startedText} · ${endedLabel} ${endedText}`
      : endedLabel && endedText
        ? `${endedLabel} ${endedText}`
        : startedText
          ? `Started ${startedText}`
          : null;

  return {
    startedAt,
    endsAt,
    endKind,
    startedLabel: 'Started',
    endedLabel,
    rangeLabel,
    caption,
  };
}

export function getAddonScheduleCaption(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
  options?: { isPaid?: boolean },
): string | null {
  return (
    getAddonBillingPeriod(tenantAddon, subscription, options)?.caption ?? null
  );
}

export type AddonCheckoutAction = 'subscribe' | 'extend' | 'renew';

export function getAddonCheckoutAction(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): AddonCheckoutAction {
  const entitlement = entitlementOf(tenantAddon, subscription);
  if (!entitlement) {
    return 'subscribe';
  }

  if (hasActiveAddonSubscription(subscription)) {
    return 'extend';
  }

  if (isAddonAccessLapsed(tenantAddon, subscription)) {
    return 'renew';
  }

  if (entitlement.status === 'trial') {
    return 'subscribe';
  }

  if (isReadableAddonEntitlement(entitlement)) {
    return 'extend';
  }

  return 'subscribe';
}

export function getAddonCheckoutActionLabel(
  action: AddonCheckoutAction,
): string {
  switch (action) {
    case 'extend':
      return 'Extend';
    case 'renew':
      return 'Renew';
    default:
      return 'Subscribe';
  }
}

export type AddonLifecycleState =
  | 'not_installed'
  | 'installed_inactive'
  | 'active';

export function getAddonLifecycleState(
  tenantAddon?: TenantAddonDto,
  subscription?: AddonSubscriptionDto,
): AddonLifecycleState {
  if (!tenantAddon) {
    return 'not_installed';
  }
  if (isAddonActiveForTenant(tenantAddon, subscription)) {
    return 'active';
  }
  return 'installed_inactive';
}

export function getAddonLifecycleLabel(state: AddonLifecycleState): string {
  switch (state) {
    case 'not_installed':
      return 'Not installed';
    case 'installed_inactive':
      return 'Installed · inactive';
    case 'active':
      return 'Active';
  }
}

export type AddonBillingBadgeTone =
  | 'green'
  | 'amber'
  | 'slate'
  | 'rose'
  | 'brand';

export interface AddonBillingPresentation {
  lifecycle: AddonLifecycleState;
  accessLabel: string;
  accessTone: AddonBillingBadgeTone;
  planBadge: { label: string; tone: AddonBillingBadgeTone } | null;
  description: string;
  checkoutAction: AddonCheckoutAction;
  showActivate: boolean;
  showOpen: boolean;
  showDeactivate: boolean;
  showCheckout: boolean;
}

export function getAddonBillingPresentation(
  tenantAddon: TenantAddonDto,
  subscription: AddonSubscriptionDto | undefined,
  options: { isFree: boolean; addonSlug?: string },
): AddonBillingPresentation {
  const lifecycle = getAddonLifecycleState(tenantAddon, subscription);
  const isCore = options.addonSlug
    ? CORE_ADDON_SLUGS.includes(options.addonSlug as AddonSlug)
    : false;
  const accessLabel = getAddonActiveLabel(tenantAddon, subscription);
  const subscribed = hasActiveAddonSubscription(subscription);
  const lapsed = isAddonAccessLapsed(tenantAddon, subscription);
  const manuallyInactive = isAddonManuallyInactive(tenantAddon);
  const checkoutAction = getAddonCheckoutAction(tenantAddon, subscription);

  let accessTone: AddonBillingBadgeTone = 'slate';
  if (lifecycle === 'active') {
    accessTone = 'green';
  } else if (lapsed) {
    accessTone = 'rose';
  } else if (manuallyInactive && subscribed) {
    accessTone = 'amber';
  } else if (manuallyInactive) {
    accessTone = 'slate';
  }

  let planBadge: AddonBillingPresentation['planBadge'] = null;
  if (options.isFree) {
    planBadge = { label: 'Free', tone: 'brand' };
  } else if (subscribed) {
    planBadge = {
      label:
        subscription?.status === 'trialing'
          ? 'Subscribed · trial'
          : 'Subscribed',
      tone: 'green',
    };
  } else if (!subscribed && lifecycle !== 'active') {
    planBadge = { label: 'Not subscribed', tone: 'amber' };
  }

  let description = '';
  if (options.isFree) {
    description =
      lifecycle === 'active'
        ? 'Included at no cost'
        : 'Activate to show this addon in your sidebar';
  } else if (lifecycle === 'active') {
    description = subscribed
      ? 'Paid subscription is active'
      : 'Subscription required for paid billing';
  } else if (manuallyInactive && subscribed) {
    description = 'Subscription is active — activate to restore sidebar access';
  } else if (lapsed) {
    description = 'Renew to restore access';
  } else if (manuallyInactive) {
    description = 'Activate or subscribe to enable this addon';
  } else {
    description = 'Subscription required for paid billing';
  }

  return {
    lifecycle,
    accessLabel,
    accessTone,
    planBadge,
    description,
    checkoutAction,
    showActivate: lifecycle === 'installed_inactive',
    showOpen: lifecycle === 'active',
    showDeactivate: lifecycle === 'active' && !isCore,
    showCheckout: !options.isFree,
  };
}

/** First unpaid parent addon that blocks install/activate of a dependent addon. */
export function findUnmetPaidDependency(
  addon: AddonCatalogItemDto,
  catalogBySlug: Map<string, AddonCatalogItemDto>,
  installedBySlug: Map<string, TenantAddonDto>,
  subscriptionBySlug?: Map<string, AddonSubscriptionDto>,
): { slug: string; name: string } | null {
  for (const depSlug of addon.dependencies ?? []) {
    const dependency = catalogBySlug.get(depSlug);
    if (!dependency || dependency.isCore || Number(dependency.price) <= 0) {
      continue;
    }

    const tenantAddon = installedBySlug.get(depSlug);
    const subscription = subscriptionBySlug?.get(depSlug);
    if (!isAddonActiveForTenant(tenantAddon, subscription)) {
      return { slug: dependency.slug, name: dependency.name };
    }
  }

  return null;
}

export function formatPaidDependencyRequirement(
  addonName: string,
  dependencyName: string,
): string {
  return `${addonName} requires ${dependencyName}. Activate or subscribe to ${dependencyName} before using ${addonName}.`;
}
