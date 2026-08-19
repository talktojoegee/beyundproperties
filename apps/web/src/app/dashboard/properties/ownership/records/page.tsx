import { redirect } from 'next/navigation';

export default function LegacyOwnershipRecordsPage() {
  redirect('/dashboard/properties/ownership-records');
}
