'use client';

import { useParams } from 'next/navigation';
import { TenantPortalInvoiceDetail } from '../../../../../components/tenant-portal/portal-invoice-detail';

export default function TenantPortalInvoiceRoute() {
  const params = useParams<{ invoiceId: string }>();
  return <TenantPortalInvoiceDetail invoiceId={params.invoiceId} />;
}
