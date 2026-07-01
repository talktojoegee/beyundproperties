'use client';

import { CRM_INVENTORY_ALERT_TYPES } from '@saas/constants';
import {
  useAcknowledgeCrmInventoryAlert,
  useCrmInventoryAlerts,
} from '@saas/hooks';
import { PageHeader } from '@saas/navigation';
import {
  Badge,
  Button,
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

export default function CrmInventoryAlertsPage() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const limit = 20;

  const { data, isLoading } = useCrmInventoryAlerts({
    page,
    limit,
    type: type || undefined,
    acknowledged,
  });
  const acknowledge = useAcknowledgeCrmInventoryAlert();

  const typeOptions = useMemo(
    () => [
      { value: '', label: 'All alert types' },
      ...CRM_INVENTORY_ALERT_TYPES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const statusOptions = useMemo(
    () => [
      { value: 'open', label: 'Open alerts' },
      { value: 'acknowledged', label: 'Acknowledged' },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Inventory alerts"
        description="Low stock, out of stock, and reorder point notifications"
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
            value={acknowledged ? 'acknowledged' : 'open'}
            onChange={(value) => {
              setAcknowledged(value === 'acknowledged');
              setPage(1);
            }}
            options={statusOptions}
          />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Product</Th>
                <Th>Alert</Th>
                <Th>Message</Th>
                <Th>On hand</Th>
                <Th>Threshold</Th>
                <Th>Created</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8} message="Loading alerts…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={8} message="No alerts found" />
              ) : (
                data?.data.map((alert, index) => (
                  <tr key={alert.id}>
                    <SerialTd index={index} page={page} limit={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/crm/inventory/products/${alert.productId}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {alert.productName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {alert.productSku}
                      </p>
                    </Td>
                    <Td>
                      <Badge tone="amber">{alert.type.replace('_', ' ')}</Badge>
                    </Td>
                    <Td className="max-w-xs truncate">{alert.message}</Td>
                    <Td>{alert.quantityOnHand}</Td>
                    <Td>{alert.threshold ?? '—'}</Td>
                    <Td>{new Date(alert.createdAt).toLocaleString()}</Td>
                    <Td>
                      {!alert.acknowledgedAt ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={acknowledge.isPending}
                          onClick={() => acknowledge.mutate(alert.id)}
                        >
                          Acknowledge
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-500">Done</span>
                      )}
                    </Td>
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
