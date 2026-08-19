import { redirect } from 'next/navigation';

export default function LegacyOwnershipRequestDetailPage({
  params,
}: {
  params: { id: string };
}) {
  redirect(`/dashboard/properties/allocation/requests/${params.id}`);
}
