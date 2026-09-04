import { redirect } from 'next/navigation';

export default function IntegrationsRedirectPage() {
  redirect('/dashboard/content-creator/settings?tab=integrations');
}
