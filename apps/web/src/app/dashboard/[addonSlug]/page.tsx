import { redirect } from 'next/navigation';
import { getDedicatedAddonDashboardPath } from '../../../lib/addon-dashboard-routes';
import { GenericAddonPage } from './generic-addon-page';

export default async function AddonPage({
  params,
}: {
  params: Promise<{ addonSlug: string }>;
}) {
  const { addonSlug } = await params;
  const dedicatedPath = getDedicatedAddonDashboardPath(addonSlug);

  if (dedicatedPath) {
    redirect(dedicatedPath);
  }

  return <GenericAddonPage addonSlug={addonSlug} />;
}
