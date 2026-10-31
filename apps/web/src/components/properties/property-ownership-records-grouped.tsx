'use client';

import { usePropertyOwnershipRecordsGrouped } from '@saas/hooks';
import { Badge, Input, Pagination, cn } from '@saas/ui';
import {
  Building2,
  ChevronRight,
  Layers,
  Search,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const OWNER_DOT_COLORS = [
  'bg-emerald-500',
  'bg-brand-500',
  'bg-violet-500',
  'bg-amber-500',
  'bg-sky-500',
  'bg-rose-500',
];

export function PropertyOwnershipRecordsGrouped() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 12;

  const { data, isLoading } = usePropertyOwnershipRecordsGrouped({
    page,
    limit,
    search,
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-slate-900/60">
        <div className="mb-1 flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <Layers className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wide">
            Ownership by property
          </span>
        </div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          {data?.meta.total ?? 0} propert
          {(data?.meta.total ?? 0) === 1 ? 'y' : 'ies'} with owners
        </h2>
        <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
          Records are grouped by property. Open a property to review all owners,
          shares, and request approved removals.
        </p>
      </section>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search property name or code..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="pl-10"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-700 dark:text-slate-300">
            No ownership records yet
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.data.map((group) => (
              <Link
                key={group.propertyId}
                href={`/dashboard/properties/ownership-records/${group.propertyId}`}
                className="group block"
              >
                <article className="relative h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 dark:border-white/10 dark:bg-slate-900/60 dark:hover:border-white/20">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                        {group.propertyName}
                      </h3>
                      {group.propertyCode ? (
                        <p className="text-xs text-slate-500">
                          {group.propertyCode}
                        </p>
                      ) : null}
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="blue">
                      <UsersRound className="mr-1 h-3 w-3" />
                      {group.ownerCount} owner
                      {group.ownerCount === 1 ? '' : 's'}
                    </Badge>
                    <Badge tone="brand">
                      {group.totalOwnershipPct}% allocated
                    </Badge>
                  </div>

                  <ul className="mt-4 space-y-2">
                    {group.owners.slice(0, 4).map((owner, ownerIndex) => (
                      <li
                        key={owner.ownerId}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={cn(
                              'h-2 w-2 shrink-0 rounded-full',
                              OWNER_DOT_COLORS[
                                ownerIndex % OWNER_DOT_COLORS.length
                              ],
                            )}
                          />
                          <span className="truncate text-slate-700 dark:text-slate-300">
                            {owner.ownerName}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium tabular-nums text-slate-600 dark:text-slate-400">
                          {owner.ownershipPct}%
                        </span>
                      </li>
                    ))}
                    {group.owners.length > 4 ? (
                      <li className="text-xs text-slate-500">
                        +{group.owners.length - 4} more
                      </li>
                    ) : null}
                  </ul>
                </article>
              </Link>
            ))}
          </div>
          {data.meta.totalPages > 1 ? (
            <Pagination
              page={page}
              totalPages={data.meta.totalPages}
              total={data.meta.total}
              pageSize={limit}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
