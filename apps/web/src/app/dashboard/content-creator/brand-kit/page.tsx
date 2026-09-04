import { redirect } from 'next/navigation';

export default function BrandKitRedirectPage() {
  redirect('/dashboard/content-creator/settings?tab=brand-kit');
}
