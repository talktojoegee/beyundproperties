'use client';

import { CRM_STOCK_MOVEMENT_TYPES } from '@saas/constants';
import { useCrmProducts, useCrmStockMovements } from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Card,
  CardBody,
  EmptyRow,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import Link from 'next/link';
import { useMemo, useState } from 'react';

function formatMovementLocation(movement: {
  type: string;
  locationName: string | null;
  fromLocationName: string | null;
  toLocationName: string | null;
}) {
  if (movement.fromLocationName && movement.toLocationName) {
    return `${movement.fromLocationName} → ${movement.toLocationName}`;
  }
  return movement.locationName ?? '—';
}

export default function CrmStockMovementsPage() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [productId, setProductId] = useState('');
  const limit = 20;

  const { data: products } = useCrmProducts({ page: 1, limit: 100 });
  const { data, isLoading } = useCrmStockMovements({
    page,
    limit,
    type: type || undefined,
    productId: productId || undefined,
  });

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All types' },
      ...CRM_STOCK_MOVEMENT_TYPES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const productOptions = useMemo(
    () => [
      { value: '', label: 'All products' },
      ...(products?.data ?? []).map((product) => ({
        value: product.id,
        label: `${product.sku} — ${product.name}`,
      })),
    ],
    [products?.data],
  );

  return (
    <>
      <PageHeader
        title="Stock movements"
        description="Purchases, sales, adjustments, returns, and transfers"
      />

      <Card className="mb-6">
        <CardBody className="grid gap-3 md:grid-cols-2">
          <SearchableSelect
            value={type}
            onChange={(value) => {
              setType(value);
              setPage(1);
            }}
            options={typeOptions}
            placeholder="Filter by type"
          />
          <SearchableSelect
            value={productId}
            onChange={(value) => {
              setProductId(value);
              setPage(1);
            }}
            options={productOptions}
            placeholder="Filter by product"
          />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Date</Th>
                <Th>Product</Th>
                <Th>Type</Th>
                <Th>Location</Th>
                <Th>Quantity</Th>
                <Th>Reference</Th>
                <Th>Recorded by</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading movements…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={8} message="No stock movements yet" />
              ) : (
                data?.data.map((movement, index) => (
                  <tr key={movement.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>{new Date(movement.createdAt).toLocaleString()}</Td>
                    <Td>
                      <Link
                        href={`/dashboard/crm/inventory/products/${movement.productId}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {movement.productName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {movement.productSku}
                      </p>
                    </Td>
                    <Td>{movement.type.replace(/_/g, ' ')}</Td>
                    <Td>{formatMovementLocation(movement)}</Td>
                    <Td>{movement.quantity}</Td>
                    <Td>{movement.reference ?? '—'}</Td>
                    <Td>{movement.createdByName ?? '—'}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </>
  );
}
