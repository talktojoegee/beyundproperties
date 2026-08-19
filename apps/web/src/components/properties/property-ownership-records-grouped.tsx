'use client';

import { usePropertyOwnershipRecordsGrouped } from '@saas/hooks';
import { Badge, Input, Pagination, cn } from '@saas/ui';
import { Building2, ChevronRight, Layers, Search, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const PROPERTY_ACCENTS = [
  'from-sky-500/20 to-blue-600/5 border-sky-200/60 dark:border-sky-500/20',
  'from-violet-500/20 to-purple-600/5 border-violet-200/60 dark:border-violet-500/20',
  'from-emerald-500/20 to-teal-600/5 border-emerald-200/60 dark:border-emerald-500/20',
  'from-amber-500/20 to-orange-600/5 border-amber-200/60 dark:border-amber-500/20',
  'from-rose-500/20 to-pink-600/5 border-rose-200/60 dark:border-rose-500/20',
];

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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <div className="mb-2 flex items-center gap-2 text-sky-100">
            <Layers className="h-5 w-5" />
            <span className="text-sm font-medium uppercase tracking-wide">
              Ownership by property
            </span>
          </div>
          <h2 className="text-2xl font-bold sm:text-3xl">
            {data?.meta.total ?? 0} propert
            {(data?.meta.total ?? 0) === 1 ? 'y' : 'ies'} with owners
          </h2>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Records are grouped by property. Open a property to review all owners,
            shares, and request approved removals.
          </p>
        </div>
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
            {data.data.map((group, index) => (
              <Link
                key={group.propertyId}
                href={`/dashboard/properties/ownership-records/${group.propertyId}`}
                className="group block"
              >
                <article
                  className={cn(
                    'relative h-full overflow-hidden rounded-2xl border bg-gradient-to-br p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:bg-slate-900/70',
                    PROPERTY_ACCENTS[index % PROPERTY_ACCENTS.length],
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                        {group.propertyName}
                      </h3>
                      {group.propertyCode ? (
                        <p className="text-xs text-slate-500">{group.propertyCode}</p>
                      ) : null}
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="blue">
                      <UsersRound className="mr-1 h-3 w-3" />
                      {group.ownerCount} owner{group.ownerCount === 1 ? '' : 's'}
                    </Badge>
                    <Badge tone="brand">{group.totalOwnershipPct}% allocated</Badge>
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
                              OWNER_DOT_COLORS[ownerIndex % OWNER_DOT_COLORS.length],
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
