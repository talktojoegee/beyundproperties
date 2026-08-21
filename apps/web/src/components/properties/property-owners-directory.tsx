'use client';

import { usePropertyOwners } from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  Input,
  Pagination,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { Eye, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { getContactTypeAccent } from '../../lib/crm-utils';

export function PropertyOwnersDirectory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 20;

  const { data, isLoading } = usePropertyOwners({
    page,
    limit,
    search: search || undefined,
    withPropertiesOnly: true,
  });

  const owners = (data?.data ?? []).filter(
    (owner) => (owner.propertyCount ?? 0) > 0,
  );

  return (
    <Card>
      <CardBody className="border-b border-slate-200/80 dark:border-slate-700/80">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[200px] flex-1 max-w-md">
            <Input
              label="Search"
              placeholder="Name or email"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <Link href="/dashboard/properties/allocation">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add via allocation
            </Button>
          </Link>
        </div>
      </CardBody>

      <CardBody className="p-0">
        <Table>
          <thead>
            <tr>
              <SerialTh />
              <Th>Owner</Th>
              <Th>Contact</Th>
              <Th>Type</Th>
              <Th>Properties</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <EmptyRow colSpan={6} message="Loading owners…" />
            ) : !owners.length ? (
              <EmptyRow
                colSpan={6}
                message="No property owners yet. Allocate a property to a CRM contact to create an owner record."
              />
            ) : (
              owners.map((owner, index) => {
                const name = `${owner.firstName} ${owner.lastName}`.trim();
                const accent = getContactTypeAccent(owner.type ?? 'client');

                return (
                  <tr key={owner.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/properties/owners/${owner.id}`}
                        className="font-medium text-slate-900 hover:underline dark:text-slate-100"
                      >
                        {name || '—'}
                      </Link>
                      {owner.company ? (
                        <div className="text-xs text-slate-500">
                          {owner.company}
                        </div>
                      ) : null}
                    </Td>
                    <Td>
                      <div>{owner.email ?? '—'}</div>
                      <div className="text-xs text-slate-500">
                        {owner.phone ?? '—'}
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={accent.badge} className="capitalize">
                        {owner.type ?? 'owner'}
                      </Badge>
                    </Td>
                    <Td>{owner.propertyCount ?? 0}</Td>
                    <Td className="text-right">
                      <Link href={`/dashboard/properties/owners/${owner.id}`}>
                        <Button size="sm" variant="secondary">
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>
                      </Link>
                    </Td>
                  </tr>
                );
              })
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
  );
}
