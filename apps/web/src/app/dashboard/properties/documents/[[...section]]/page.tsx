'use client';

import { DOCUMENTS_NAV_OPERATIONS } from '@saas/constants';
import { use } from 'react';
import { PropertiesSubsectionPage } from '../../../../../components/properties/properties-subsection-page';

const BASE_HREF = '/properties/documents';

export default function DocumentsSectionPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section } = use(params);

  return (
    <PropertiesSubsectionPage
      navItems={DOCUMENTS_NAV_OPERATIONS}
      baseHref={BASE_HREF}
      sectionPath={section?.join('/') ?? ''}
      groupDescription="Property documents, title deeds, compliance certificates, and expiry alerts."
      requiresCrm
      crmFeatureLabel="Documents & Compliance"
    />
  );
}
