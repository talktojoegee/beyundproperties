'use client';

import { INSPECTION_NAV_OPERATIONS } from '@saas/constants';
import { Card, CardBody } from '@saas/ui';
import Link from 'next/link';
import { use } from 'react';
import { InspectionAddonGate } from '../../../../components/inspection/inspection-addon-gate';

const SECTION_LABELS = Object.fromEntries(
  INSPECTION_NAV_OPERATIONS.map((item) => [
    item.href === '/inspection' ? '' : item.href.replace('/inspection/', ''),
    item.label,
  ]),
);

export default function InspectionSectionPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section } = use(params);
  const sectionPath = section?.join('/') ?? '';
  const title = SECTION_LABELS[sectionPath] ?? 'Inspections';
  const description =
    sectionPath === ''
      ? 'Property and unit inspections, checklists, reports, and defect tracking.'
      : `Manage ${title.toLowerCase()} for your portfolio.`;

  return (
    <InspectionAddonGate title={title} description={description}>
      {sectionPath === '' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {INSPECTION_NAV_OPERATIONS.filter(
            (item) => item.id !== 'inspection-overview',
          ).map((item) => (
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
              {title} workflows are coming soon. Your Inspections addon is
              active and ready for this module.
            </p>
          </CardBody>
        </Card>
      )}
    </InspectionAddonGate>
  );
}
