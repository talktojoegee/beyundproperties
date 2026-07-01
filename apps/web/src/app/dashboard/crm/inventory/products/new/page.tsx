'use client';

import { CrmProductForm } from '../../../../../../components/crm/crm-product-form';
import { PageHeader } from '@saas/navigation';
import { Card, CardBody } from '@saas/ui';
import { useRouter } from 'next/navigation';

export default function NewCrmProductPage() {
  const router = useRouter();

  return (
    <>
      <PageHeader
        title="Add product"
        description="Create a physical, service, or virtual product for invoicing and stock"
      />

      <Card>
        <CardBody>
          <CrmProductForm
            variant="page"
            onSuccess={(product) =>
              router.push(`/dashboard/crm/inventory/products/${product.id}`)
            }
            onCancel={() => router.back()}
          />
        </CardBody>
      </Card>
    </>
  );
}
