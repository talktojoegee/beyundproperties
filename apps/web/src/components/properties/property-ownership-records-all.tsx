'use client';

import { usePropertyOwnershipRecords } from '@saas/hooks';
import { Badge, Card, CardBody, CardHeader, Input, Pagination, Table, Td, Th, cn } from '@saas/ui';
import {
  Calendar,
  Home,
  Layers,
  Mail,
  Search,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { useState } from 'react';

function parsePct(value: string) {
  return Number.parseFloat(value) || 0;
}

export function PropertyOwnershipRecordsAll() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 50;
  const { data, isLoading } = usePropertyOwnershipRecords({
    page,
    limit,
    search,
  });

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      {
        propertyId: string;
        propertyName: string;
        propertyCode: string | null;
        rows: typeof data.data;
        totalPct: number;
      }
    >();
    for (const row of data?.data ?? []) {
      const existing = map.get(row.propertyId);
      if (existing) {
        existing.rows.push(row);
        existing.totalPct += parsePct(row.ownershipPct);
      } else {
        map.set(row.propertyId, {
          propertyId: row.propertyId,
          propertyName: row.propertyName,
          propertyCode: row.propertyCode,
          rows: [row],
          totalPct: parsePct(row.ownershipPct),
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.propertyName.localeCompare(b.propertyName),
    );
  }, [data?.data]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="All allocations"
          description="All property–owner allocations grouped by property."
          action={
            <Badge tone="brand">
              {data?.meta.total ?? 0} allocation
              {(data?.meta.total ?? 0) === 1 ? '' : 's'}
            </Badge>
          }
        />
        <CardBody className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search property or owner..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
          </div>

          {isLoading ? (
            <p className="text-sm text-slate-500">Loading allocations…</p>
          ) : grouped.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/30">
              <Home className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-medium text-slate-700 dark:text-slate-300">
                No ownership records yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Submit a property allocation to create ownership records.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {grouped.map((group) => (
                <div
                  key={group.propertyId}
                  className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 px-4 py-3 dark:bg-slate-900/40">
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/properties/ownership-records/${group.propertyId}`}
                        className="font-semibold text-slate-900 hover:text-brand-600 dark:text-slate-100"
                      >
                        {group.propertyName}
                      </Link>
                      {group.propertyCode ? (
                        <p className="text-xs text-slate-500">{group.propertyCode}</p>
                      ) : null}
                    </div>
                    <Badge tone="brand">{group.totalPct.toFixed(2)}% allocated</Badge>
                  </div>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Owner</Th>
                        <Th>Email</Th>
                        <Th>Share</Th>
                        <Th>Allocated</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row) => (
                        <tr key={`${row.propertyId}-${row.ownerId}`}>
                          <Td>
                            <Link
                              href={`/dashboard/properties/owners/${row.ownerId}`}
                              className="flex items-center gap-1 font-medium text-brand-600 hover:underline"
                            >
                              <User className="h-3.5 w-3.5 shrink-0" />
                              {row.ownerName}
                            </Link>
                          </Td>
                          <Td className="text-slate-600 dark:text-slate-300">
                            {row.ownerEmail ? (
                              <span className="inline-flex items-center gap-1">
                                <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                                {row.ownerEmail}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </Td>
                          <Td>
                            <Badge tone="brand">{row.ownershipPct}%</Badge>
                          </Td>
                          <Td className="text-sm text-slate-600 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              {new Date(row.allocatedAt).toLocaleDateString()}
                            </span>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              ))}
            </div>
          )}

          {data && data.meta.totalPages > 1 ? (
            <Pagination
              page={page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              pageSize={limit}
              onPageChange={setPage}
            />
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
