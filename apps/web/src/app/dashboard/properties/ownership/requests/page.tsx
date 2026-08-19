import { redirect } from 'next/navigation';

export default function LegacyOwnershipRequestsPage() {
  redirect('/dashboard/properties/allocation/requests');
}
