'use client';

import { useParams } from 'next/navigation';
import { CrmContactDetailView } from '../../../../../components/crm/crm-contact-detail-view';

export default function CrmContactDetailPage() {
  const params = useParams<{ id: string }>();

  return <CrmContactDetailView contactId={params.id} />;
}
