import { redirect } from 'next/navigation';

export default function LegacyOwnershipPendingPage() {
  redirect('/dashboard/properties/allocation/pending');
}
