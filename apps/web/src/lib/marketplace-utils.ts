import {
  ADDON_TRIAL_DAYS,
  isExpiredAddonEntitlement,
  isReadableAddonEntitlement,
} from '@saas/constants';
import { AddonSubscriptionDto, TenantAddonDto } from '@saas/types';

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
  if (entitlement && isExpiredAddonEntitlement(entitlement)) {
    return 'Expired';
  }

  if (entitlement && isReadableAddonEntitlement(entitlement)) {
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

  if (subscription && ['active', 'trialing'].includes(subscription.status)) {
    return subscription.status === 'trialing'
      ? 'Subscribed · trial'
      : 'Subscribed';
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
  const expired = entitlement
    ? isExpiredAddonEntitlement(entitlement)
    : false;
  const readable = entitlement
    ? isReadableAddonEntitlement(entitlement)
    : false;
  const status = entitlement?.status;
  const paidSubscription = Boolean(
    subscription && ['active', 'trialing'].includes(subscription.status),
  );

  const startedAt =
    toDate(tenantAddon?.activatedAt) ??
    toDate(tenantAddon?.installedAt) ??
    null;

  let endsAt: Date | null = null;
  let endKind: AddonPeriodEndKind | null = null;

  if (expired) {
    endsAt =
      toDate(entitlement?.currentPeriodEnd) ??
      toDate(entitlement?.graceEndsAt) ??
      toDate(entitlement?.trialEndsAt);
    endKind = endsAt ? 'expired' : null;
  } else if (status === 'trial' || (readable && !paidSubscription && isPaid && status !== 'active')) {
    endsAt =
      toDate(entitlement?.trialEndsAt) ??
      fallbackTrialEndFromInstall(tenantAddon?.installedAt);
    endKind = endsAt ? 'trial' : null;
  } else if (status === 'grace' || status === 'readonly') {
    endsAt =
      toDate(entitlement?.graceEndsAt) ??
      toDate(entitlement?.currentPeriodEnd);
    endKind = endsAt ? 'due' : null;
  } else if (readable && (paidSubscription || (isPaid && status === 'active'))) {
    endsAt = toDate(entitlement?.currentPeriodEnd);
    if (!endsAt && tenantAddon?.activatedAt) {
      endsAt = addCalendarMonths(new Date(tenantAddon.activatedAt), 1);
    }
    endKind = endsAt ? 'expires' : null;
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
    endedLabel && endedText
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
  if (isExpiredAddonEntitlement(entitlement)) {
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

export function getAddonCheckoutActionLabel(action: AddonCheckoutAction): string {
  switch (action) {
    case 'extend':
      return 'Extend';
    case 'renew':
      return 'Renew';
    default:
      return 'Subscribe';
  }
}
