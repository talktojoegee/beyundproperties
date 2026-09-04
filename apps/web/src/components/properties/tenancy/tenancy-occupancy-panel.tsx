'use client';

import { useLeases } from '@saas/hooks';
import {
  Card,
  CardBody,
  EmptyRow,
  Pagination,
  SerialTd,
  SerialTh,
  StatCard,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Building2, DoorOpen, Home } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  LeaseStatusBadge,
  formatLeaseAmount,
  formatLeaseDate,
} from './tenancy-shared';

export function TenancyOccupancyPanel() {
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data: activeLeases, isLoading: activeLoading } = useLeases({
    page: 1,
    limit: 1,
    status: 'active',
  });
  const { data: draftLeases, isLoading: draftLoading } = useLeases({
    page: 1,
    limit: 1,
    status: 'draft',
  });
  const { data, isLoading } = useLeases({
    page,
    limit,
    status: 'active',
  });

  const statsLoading = activeLoading || draftLoading;
  const occupied = activeLeases?.meta.total ?? 0;
  const pending = draftLeases?.meta.total ?? 0;

  const rows = useMemo(() => data?.data ?? [], [data?.data]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Occupied units"
          value={statsLoading ? '…' : String(occupied)}
          icon={<Home className="h-5 w-5" />}
        />
        <StatCard
          label="Pending move-ins"
          value={statsLoading ? '…' : String(pending)}
          icon={<DoorOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Occupancy rate"
          value={
            statsLoading
              ? '…'
              : occupied + pending > 0
                ? `${Math.round((occupied / (occupied + pending)) * 100)}%`
                : '—'
          }
          icon={<Building2 className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Unit</Th>
                <Th>Tenant</Th>
                <Th>Lease start</Th>
                <Th>Lease end</Th>
                <Th>Annual rent</Th>
                <Th>Paid</Th>
                <Th>Balance</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={9} message="Loading occupancy…" />
              ) : !rows.length ? (
                <EmptyRow
                  colSpan={9}
                  message="No active leases. Activate a draft lease after move-in to mark a unit as occupied."
                />
              ) : (
                rows.map((lease, index) => (
                  <tr key={lease.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td className="font-medium">{lease.unitNumber}</Td>
                    <Td>{lease.residentName}</Td>
                    <Td>{formatLeaseDate(lease.startDate)}</Td>
                    <Td>{formatLeaseDate(lease.endDate)}</Td>
                    <Td>{formatLeaseAmount(lease.rentAmount)}</Td>
                    <Td>{formatLeaseAmount(lease.amountPaid)}</Td>
                    <Td>{formatLeaseAmount(lease.balanceDue)}</Td>
                    <Td>
                      <LeaseStatusBadge status={lease.status} />
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>

        {data?.meta && data.meta.totalPages > 1 ? (
          <CardBody className="border-t border-slate-200/80 py-3 dark:border-slate-700/80">
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              pageSize={limit}
              onPageChange={setPage}
            />
          </CardBody>
        ) : null}
      </Card>
    </div>
  );
}
