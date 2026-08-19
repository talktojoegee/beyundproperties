import { redirect } from 'next/navigation';

export default function LegacyPropertyOwnersPage() {
  redirect('/dashboard/properties/owners');
}
