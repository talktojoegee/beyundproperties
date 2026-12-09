'use client';

import { PropertySectionNavItem } from '@saas/constants';
import { Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import { ComponentType, ReactNode } from 'react';
import { PropertiesCrmAddonGate } from './properties-crm-addon-gate';
import { PropertiesSetupPage } from './properties-setup-page';

function buildSectionLabels(
  navItems: PropertySectionNavItem[],
  baseHref: string,
): Record<string, string> {
  return Object.fromEntries(
    navItems.map((item) => [
      item.href === baseHref ? '' : item.href.replace(`${baseHref}/`, ''),
      item.label,
    ]),
  );
}

type SubsectionGate = ComponentType<{
  title: string;
  description: string;
  children: ReactNode;
}>;

export function PropertiesSubsectionPage({
  navItems,
  baseHref,
  sectionPath,
  groupDescription,
  requiresCrm = false,
  crmFeatureLabel,
  Gate = PropertiesSetupPage,
}: {
  navItems: PropertySectionNavItem[];
  baseHref: string;
  sectionPath: string;
  groupDescription: string;
  requiresCrm?: boolean;
  crmFeatureLabel?: string;
  Gate?: SubsectionGate;
}) {
  const labels = buildSectionLabels(navItems, baseHref);
  const overviewItem = navItems.find((item) => item.href === baseHref);
  const title = labels[sectionPath] ?? overviewItem?.label ?? 'Properties';
  const description =
    sectionPath === ''
      ? groupDescription
      : `${labels[sectionPath] ?? title} for your property portfolio.`;

  const content =
    sectionPath === '' ? (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {navItems
          .filter((item) => item.href !== baseHref)
          .map((item) => (
            <Link key={item.id} href={`/dashboard${item.href}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardBody>
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Open {item.label.toLowerCase()}
                  </p>
                </CardBody>
              </Card>
            </Link>
          ))}
      </div>
    ) : (
      <Card>
        <CardBody>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {title} workflows are coming soon. This module is part of your
            Properties portfolio subscription.
          </p>
        </CardBody>
      </Card>
    );

  return (
    <Gate title={title} description={description}>
      {requiresCrm ? (
        <PropertiesCrmAddonGate featureLabel={crmFeatureLabel ?? title}>
          {content}
        </PropertiesCrmAddonGate>
      ) : (
        content
      )}
    </Gate>
  );
}
