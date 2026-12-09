'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { Megaphone } from 'lucide-react';
import { ReactNode } from 'react';
import { NestedPropertyAddonGate } from './nested-property-addon-gate';

export function PropertyListingsAddonGate({
  title,
  description,
  children,
  action,
  hideHeader = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
  hideHeader?: boolean;
}) {
  return (
    <NestedPropertyAddonGate
      addonSlug={ADDON_SLUGS.PROPERTY_LISTINGS}
      name="Property Listing"
      title={title}
      description={description}
      action={action}
      hideHeader={hideHeader}
      icon={<Megaphone className="h-5 w-5" />}
      promptDescription="Publish and manage property listings for sale or rent with media and lead capture."
    >
      {children}
    </NestedPropertyAddonGate>
  );
}
