import { redirect } from 'next/navigation';

export default function LegacyOwnershipAllocationPage() {
  redirect('/dashboard/properties/allocation');
}
