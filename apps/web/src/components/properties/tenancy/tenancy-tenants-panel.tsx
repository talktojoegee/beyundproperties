'use client';

import { useCreateResident, useResidents } from '@saas/hooks';
import { RESIDENT_ID_TYPES } from '@saas/constants';
import {
  Button,
  Card,
  CardBody,
  Dialog,
  EmptyRow,
  Input,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import { CreateResidentInput } from '@saas/validation';
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { TenantRegistrationForm } from './tenant-registration-form';
import { residentDisplayName } from './tenancy-shared';

function idTypeLabel(value?: string | null) {
  return (
    RESIDENT_ID_TYPES.find((item) => item.value === value)?.label ??
    value ??
    '—'
  );
}

export function TenancyTenantsPanel() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const limit = 20;

  const { data, isLoading } = useResidents({
    page,
    limit,
    search: search || undefined,
  });
  const createResident = useCreateResident();

  async function handleCreate(values: CreateResidentInput) {
    try {
      await createResident.mutateAsync(values);
      notifyTransactionSuccess('Tenant registered');
      setDialogOpen(false);
    } catch (error) {
      notifyTransactionError(
        'Could not register tenant',
        error instanceof Error ? error.message : undefined,
      );
      throw error;
    }
  }

  return (
    <>
      <Card>
        <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[200px] flex-1 max-w-md">
              <Input
                label="Search"
                placeholder="Name, phone, or email"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Register tenant
            </Button>
          </div>
        </CardBody>

        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Tenant</Th>
                <Th>Phone</Th>
                <Th>Identification</Th>
                <Th>Occupation</Th>
                <Th>Active leases</Th>
                <Th className="w-24"> </Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading tenants…" />
              ) : !data?.data.length ? (
                <EmptyRow
                  colSpan={7}
                  message="No tenants registered yet. Complete the Nigeria tenant registration form to get started."
                />
              ) : (
                data.data.map((resident, index) => (
                  <tr key={resident.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/properties/tenancy/tenants/${resident.id}`}
                        className="font-medium text-slate-900 hover:text-brand-600 dark:text-slate-100"
                      >
                        {residentDisplayName(resident)}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {resident.profile.stateOfOrigin ?? '—'}
                        {resident.email ? ` · ${resident.email}` : ''}
                      </div>
                    </Td>
                    <Td>{resident.phone ?? '—'}</Td>
                    <Td>
                      <div>{idTypeLabel(resident.profile.idType)}</div>
                      <div className="text-xs text-slate-500">
                        {resident.profile.idNumber ?? '—'}
                      </div>
                    </Td>
                    <Td>{resident.profile.occupation ?? '—'}</Td>
                    <Td>{resident.activeLeases}</Td>
                    <Td>
                      <Link
                        href={`/dashboard/properties/tenancy/tenants/${resident.id}`}
                      >
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                      </Link>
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

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Tenant registration"
        description="Personal details, KYC, employment, and references."
        size="xl"
        className="max-w-4xl"
      >
        <TenantRegistrationForm
          onSubmit={handleCreate}
          isSubmitting={createResident.isPending}
          onCancel={() => setDialogOpen(false)}
        />
      </Dialog>
    </>
  );
}
