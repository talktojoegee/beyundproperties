'use client';

import { useAddonAccess } from '@saas/hooks';
import { Badge, Button, Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import { ReactNode } from 'react';
import { getAddonScheduleCaption } from '../../lib/marketplace-utils';

export function AddonSubscriptionPrompt({
  name,
  description,
  needsRenewal = false,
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
  const caption = scheduleCaption ?? getAddonScheduleCaption(addon);
  const pendingPayment = addon?.status === 'suspended';
  const renewHref = addonSlug
    ? `/dashboard/billing?addon=${encodeURIComponent(addonSlug)}`
    : '/dashboard/billing';
  const subscribeHref = addonSlug
    ? `/dashboard/marketplace?addon=${encodeURIComponent(addonSlug)}`
    : marketplaceHref;
  const ctaHref = needsRenewal || pendingPayment ? renewHref : subscribeHref;
  const ctaLabel = pendingPayment
    ? `Pay for ${name}`
    : needsRenewal
      ? 'Renew subscription'
      : `Subscribe to ${name}`;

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
              <Badge tone="amber">
                {pendingPayment
                  ? 'Payment required'
                  : needsRenewal
                    ? 'Expired'
                    : 'Premium'}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {pendingPayment
                ? `${name} requires a paid subscription. Complete Paystack checkout to unlock access.`
                : needsRenewal
                  ? `Your ${name} subscription has expired. Renew it to restore access to this feature.`
                  : description}
            </p>
            {caption ? (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {caption}
              </p>
            ) : null}
          </div>
        </div>
        <Link href={ctaHref}>
          <Button>{ctaLabel}</Button>
        </Link>
      </CardBody>
    </Card>
  );
}
