'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { Landmark } from 'lucide-react';
import { ReactNode } from 'react';
import { NestedPropertyAddonGate } from './nested-property-addon-gate';

export function EstatesAddonGate({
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
      addonSlug={ADDON_SLUGS.ESTATES}
      name="Estates / Communities"
      title={title}
      description={description}
      action={action}
      hideHeader={hideHeader}
      icon={<Landmark className="h-5 w-5" />}
      promptDescription="Group properties into estates and communities. Free to install once Properties is active."
    >
      {children}
    </NestedPropertyAddonGate>
  );
}
