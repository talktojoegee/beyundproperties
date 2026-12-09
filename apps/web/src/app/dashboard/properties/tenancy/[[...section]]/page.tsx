'use client';

import { TENANCY_NAV_OPERATIONS } from '@saas/constants';
import { use } from 'react';
import { PropertiesTenancyShell } from '../../../../../components/properties/properties-tenancy-shell';
import { TenancyLeasesPanel } from '../../../../../components/properties/tenancy/tenancy-leases-panel';
import { TenancyRenewalRequestsPanel } from '../../../../../components/properties/tenancy/tenancy-renewal-requests-panel';
import { TenancyOccupancyPanel } from '../../../../../components/properties/tenancy/tenancy-occupancy-panel';
import { TenancyOverviewPanel } from '../../../../../components/properties/tenancy/tenancy-overview-panel';
import { TenancySettingsPanel } from '../../../../../components/properties/tenancy/tenancy-settings-panel';
import { TenancyTenantsPanel } from '../../../../../components/properties/tenancy/tenancy-tenants-panel';
import { TenancyVacantUnitsPanel } from '../../../../../components/properties/tenancy/tenancy-vacant-units-panel';
import { MaintenanceBoard } from '../../../../../components/properties/tenancy/maintenance-board';

const GROUP_DESCRIPTION =
  'Tenants, leases, occupancy, move-in/out, renewals, and notices.';

function buildSectionLabels() {
  const baseHref = '/properties/tenancy';
  return Object.fromEntries(
    TENANCY_NAV_OPERATIONS.map((item) => [
      item.href === baseHref ? '' : item.href.replace(`${baseHref}/`, ''),
      item.label,
    ]),
  );
}

const SECTION_LABELS = buildSectionLabels();

function resolveSectionContent(sectionPath: string) {
  switch (sectionPath) {
    case '':
      return <TenancyOverviewPanel />;
    case 'tenants':
      return <TenancyTenantsPanel />;
    case 'occupancy':
      return <TenancyOccupancyPanel />;
    case 'leases':
      return <TenancyLeasesPanel view="leases" />;
    case 'move-in-out':
      return <TenancyLeasesPanel view="move" />;
    case 'vacant-units':
      return <TenancyVacantUnitsPanel />;
    case 'renewals':
      return (
        <div className="space-y-6">
          <TenancyRenewalRequestsPanel />
          <TenancyLeasesPanel view="renewals" />
        </div>
      );
    case 'evictions':
      return <TenancyLeasesPanel view="evictions" />;
    case 'maintenance':
      return <MaintenanceBoard />;
    case 'settings':
      return <TenancySettingsPanel />;
    default:
      return (
        <div className="rounded-xl border border-slate-200/80 bg-white px-6 py-8 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          This tenancy section could not be found.
        </div>
      );
  }
}

export default function TenancySectionPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section } = use(params);
  const sectionPath = section?.join('/') ?? '';
  const overviewItem = TENANCY_NAV_OPERATIONS.find(
    (item) => item.href === '/properties/tenancy',
  );
  const title = SECTION_LABELS[sectionPath] ?? overviewItem?.label ?? 'Tenancy';
  const description =
    sectionPath === ''
      ? GROUP_DESCRIPTION
      : `${SECTION_LABELS[sectionPath] ?? title} for your property portfolio.`;

  return (
    <PropertiesTenancyShell title={title} description={description}>
      {resolveSectionContent(sectionPath)}
    </PropertiesTenancyShell>
  );
}
