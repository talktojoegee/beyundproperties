import { redirect } from 'next/navigation';

export default function PropertyCategoriesRedirectPage() {
  redirect('/dashboard/properties/settings?tab=categories');
}
