import { redirect } from 'next/navigation';

export default function PropertyTypesRedirectPage() {
  redirect('/dashboard/properties/settings?tab=types');
}
