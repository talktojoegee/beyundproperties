'use client';

import { usePropertyOwners } from '@saas/hooks';
import { Button, Input, Pagination } from '@saas/ui';
import { Plus, Search, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PropertyOwnerCard } from './property-owner-card';

export function PropertyOwnersDirectory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 24;

  const { data, isLoading } = usePropertyOwners({
    page,
    limit,
    search,
    withPropertiesOnly: true,
  });

  const owners = (data?.data ?? []).filter(
    (owner) => (owner.propertyCount ?? 0) > 0,
  );

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-violet-600 to-indigo-700 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-emerald-400/20 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-brand-100">
              <Users className="h-5 w-5" />
              <span className="text-sm font-medium uppercase tracking-wide">
                Property owners
              </span>
            </div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              {data?.meta.total ?? 0} owner
              {(data?.meta.total ?? 0) === 1 ? '' : 's'}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-brand-100/90">
              Browse individuals and entities with active property allocations.
              Click any card to open the full owner profile.
            </p>
          </div>
          <Link href="/dashboard/properties/allocation">
            <Button className="border-0 bg-white text-brand-700 hover:bg-white/90">
              <Plus className="h-4 w-4" />
              Add via allocation
            </Button>
          </Link>
        </div>
      </section>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search by name or email..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="pl-10"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : !owners.length ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/30">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-700 dark:text-slate-300">
            No property owners yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Allocate a property to a CRM contact to create an owner record.
          </p>
          <Link href="/dashboard/properties/allocation" className="mt-4 inline-block">
            <Button>
              <Plus className="h-4 w-4" />
              New allocation
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {owners.map((owner, index) => (
              <PropertyOwnerCard key={owner.id} owner={owner} index={index} />
            ))}
          </div>
          {data && data.meta.totalPages > 1 ? (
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
