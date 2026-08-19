import { redirect } from 'next/navigation';

export default function LegacyOwnershipAuditPage() {
  redirect('/dashboard/audit-trail');
}
