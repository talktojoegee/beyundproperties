'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { PieChart } from 'lucide-react';
import { ReactNode } from 'react';
import { NestedPropertyAddonGate } from './nested-property-addon-gate';

export function PropertyReportsAddonGate({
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
      addonSlug={ADDON_SLUGS.PROPERTY_REPORTS}
      name="Property Reports & Analytics"
      title={title}
      description={description}
      action={action}
      hideHeader={hideHeader}
      icon={<PieChart className="h-5 w-5" />}
      promptDescription="Occupancy, collections, and portfolio analytics under Properties."
    >
      {children}
    </NestedPropertyAddonGate>
  );
}
