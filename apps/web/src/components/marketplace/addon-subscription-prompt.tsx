'use client';

import { ApiError } from '@saas/api-client';
import {
  useActivateAddon,
  useAddonAccess,
  useMarketplaceCatalog,
  useSubscriptions,
} from '@saas/hooks';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import { Loader2, Power } from 'lucide-react';
import Link from 'next/link';
import { ReactNode, useMemo, useState } from 'react';
import {
  getAddonScheduleCaption,
  hasActiveAddonSubscription,
  isAddonAccessLapsed,
  isAddonManuallyInactive,
} from '../../lib/marketplace-utils';

export function AddonSubscriptionPrompt({
  name,
  description,
  needsRenewal: _needsRenewal = false,
  icon,
  marketplaceHref = '/dashboard/marketplace',
  addonSlug,
  scheduleCaption,
}: {
  name: string;
  description: string;
  needsRenewal?: boolean;
  icon?: ReactNode;
  marketplaceHref?: string;
  addonSlug?: string;
  scheduleCaption?: string | null;
}) {
  const { addon } = useAddonAccess(addonSlug ?? '', Boolean(addonSlug));
  const { data: subscriptions } = useSubscriptions();
  const { data: catalog } = useMarketplaceCatalog();
  const activateAddon = useActivateAddon();
  const [activateError, setActivateError] = useState<string | null>(null);

  const subscription = useMemo(
    () => subscriptions?.find((item) => item.addonSlug === addonSlug),
    [subscriptions, addonSlug],
  );

  const catalogItem = useMemo(
    () => catalog?.find((item) => item.slug === addonSlug),
    [catalog, addonSlug],
  );

  const catalogPrice = catalogItem ? Number(catalogItem.price) : 0;
  const isFree = Boolean(
    catalogItem && (catalogPrice <= 0 || catalogItem.isCore),
  );

  const caption =
    scheduleCaption ?? getAddonScheduleCaption(addon, subscription);
  const manuallyInactive = isAddonManuallyInactive(addon);
  const subscribed = hasActiveAddonSubscription(subscription);
  const lapsed = addon ? isAddonAccessLapsed(addon, subscription) : false;
  const needsActivation = Boolean(
    addon && manuallyInactive && !lapsed && (subscribed || isFree),
  );
  const needsCheckout = Boolean(
    addon && manuallyInactive && !lapsed && !subscribed && !isFree,
  );
  const needsPayment = Boolean(
    addon && !manuallyInactive && !lapsed && !subscribed,
  );

  const billingHref = addonSlug
    ? `/dashboard/billing?addon=${encodeURIComponent(addonSlug)}`
    : '/dashboard/billing';
  const subscribeHref = addonSlug
    ? `/dashboard/marketplace?addon=${encodeURIComponent(addonSlug)}`
    : marketplaceHref;

  let badgeLabel: string;
  let bodyText: string;
  let cta: ReactNode;

  if (needsActivation) {
    badgeLabel = subscribed ? 'Deactivated' : 'Inactive';
    bodyText = subscribed
      ? `Your ${name} subscription is active. Activate it to restore access to this feature.`
      : `Activate ${name} to unlock access to this feature.`;
    cta = (
      <Button
        type="button"
        disabled={!addonSlug || activateAddon.isPending}
        onClick={() => {
          if (!addonSlug) {
            return;
          }

          setActivateError(null);
          void activateAddon.mutateAsync(addonSlug).catch((err) => {
            setActivateError(
              err instanceof ApiError ? err.message : 'Activation failed.',
            );
          });
        }}
      >
        {activateAddon.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Power className="mr-2 h-4 w-4" />
        )}
        Activate {name}
      </Button>
    );
  } else if (lapsed) {
    badgeLabel = 'Expired';
    bodyText = `Your ${name} subscription has expired. Renew it to restore access to this feature.`;
    cta = (
      <Link href={billingHref}>
        <Button>Renew subscription</Button>
      </Link>
    );
  } else if (needsCheckout || needsPayment) {
    badgeLabel = 'Payment required';
    bodyText = `${name} requires a paid subscription. Complete checkout to unlock access.`;
    cta = (
      <Link href={needsCheckout ? billingHref : subscribeHref}>
        <Button>Subscribe to {name}</Button>
      </Link>
    );
  } else {
    badgeLabel = 'Premium';
    bodyText = description;
    cta = (
      <Link href={subscribeHref}>
        <Button>Subscribe to {name}</Button>
      </Link>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start gap-3">
          {icon ? (
            <div className="rounded-lg bg-amber-100 p-2 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
              {icon}
            </div>
          ) : null}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                {name}
              </h3>
              <Badge tone={lapsed ? 'red' : 'amber'}>{badgeLabel}</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {bodyText}
            </p>
            {caption ? (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {caption}
              </p>
            ) : null}
            {activateError ? (
              <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                {activateError}
              </p>
            ) : null}
          </div>
        </div>
        {cta}
      </CardBody>
    </Card>
  );
}
