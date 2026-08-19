'use client';

import { usePropertyCoOwnership } from '@saas/hooks';
import type { PropertyCoOwnershipDto } from '@saas/types';
import { Badge, Input, Pagination, cn } from '@saas/ui';
import {
  ChevronRight,
  Home,
  PieChart,
  Search,
  UserRound,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

const CARD_ACCENTS = [
  'border-l-brand-500 from-brand-500/[0.05] to-white dark:to-slate-900',
  'border-l-sky-500 from-sky-500/[0.05] to-white dark:to-slate-900',
  'border-l-slate-400 from-slate-400/[0.06] to-white dark:to-slate-900',
];

const SHARE_SEGMENT_COLORS = [
  'bg-brand-600',
  'bg-brand-400',
  'bg-sky-500',
  'bg-slate-400',
];

function parsePct(value: string) {
  return Number.parseFloat(value) || 0;
}

function getOwnerInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function shareSegmentColor(index: number) {
  return SHARE_SEGMENT_COLORS[index % SHARE_SEGMENT_COLORS.length];
}

function CoOwnershipPropertyCard({
  item,
  index,
}: {
  item: PropertyCoOwnershipDto;
  index: number;
}) {
  const totalPct = parsePct(item.totalOwnershipPct);
  const isFullyAllocated = totalPct >= 100;
  const cardAccent = CARD_ACCENTS[index % CARD_ACCENTS.length];

  return (
    <article
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200 border-l-4 bg-gradient-to-br shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700',
        cardAccent,
      )}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/dashboard/properties/ownership-records/${item.propertyId}`}
            className="group min-w-0 flex-1"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:bg-brand-500/15">
                <Home className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-semibold text-slate-900 group-hover:text-brand-600 dark:text-slate-100">
                  {item.propertyName}
                </h3>
                {item.propertyCode ? (
                  <p className="text-xs text-slate-500">{item.propertyCode}</p>
                ) : null}
              </div>
            </div>
          </Link>
          <Link
            href={`/dashboard/properties/ownership-records/${item.propertyId}`}
            className="shrink-0 text-slate-400 transition hover:text-brand-600"
          >
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="blue">
            <UsersRound className="mr-1 h-3 w-3" />
            {item.ownerCount} owners
          </Badge>
          <Badge tone={isFullyAllocated ? 'brand' : 'amber'}>
            {item.totalOwnershipPct}% allocated
          </Badge>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50/80 p-3 dark:bg-slate-800/40">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <PieChart className="h-3.5 w-3.5" />
              Ownership split
            </span>
            <span>{item.totalOwnershipPct}% total</span>
          </div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-white shadow-inner dark:bg-slate-900/60">
            {item.owners.map((owner, ownerIndex) => {
              const pct = parsePct(owner.ownershipPct);
              if (pct <= 0) return null;
              return (
                <div
                  key={owner.ownerId}
                  className={cn('h-full', shareSegmentColor(ownerIndex))}
                  style={{ width: `${pct}%` }}
                  title={`${owner.ownerName}: ${owner.ownershipPct}%`}
                />
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {item.owners.map((owner, ownerIndex) => (
              <span
                key={owner.ownerId}
                className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    shareSegmentColor(ownerIndex),
                  )}
                />
                {owner.ownerName}
              </span>
            ))}
          </div>
        </div>

        <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          {item.owners.map((owner, ownerIndex) => {
            const pct = parsePct(owner.ownershipPct);
            const avatarTone =
              ownerIndex % 2 === 0
                ? 'bg-brand-500/12 text-brand-700 dark:text-brand-300'
                : 'bg-sky-500/12 text-sky-700 dark:text-sky-300';

            return (
              <li key={owner.ownerId}>
                <Link
                  href={`/dashboard/properties/owners/${owner.ownerId}`}
                  className="group/owner flex items-center gap-3 rounded-xl border border-transparent p-2.5 transition hover:border-slate-200 hover:bg-white/80 dark:hover:border-slate-700 dark:hover:bg-slate-800/50"
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold',
                      avatarTone,
                    )}
                  >
                    {getOwnerInitials(owner.ownerName) || '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900 group-hover/owner:text-brand-600 dark:text-slate-100">
                        {owner.ownerName}
                      </p>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-brand-600">
                        {owner.ownershipPct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          shareSegmentColor(ownerIndex),
                        )}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}

export function PropertyCoOwnershipPanel() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 9;

  const { data, isLoading } = usePropertyCoOwnership({ page, limit, search });

  const stats = useMemo(() => {
    const rows = data?.data ?? [];
    const ownerTotal = rows.reduce((sum, item) => sum + item.ownerCount, 0);
    const fullyAllocated = rows.filter(
      (item) => parsePct(item.totalOwnershipPct) >= 100,
    ).length;
    return { ownerTotal, fullyAllocated };
  }, [data?.data]);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-600 to-slate-700 px-6 py-5 text-white shadow-md sm:px-8 sm:py-6">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 text-brand-100">
              <UsersRound className="h-4 w-4" />
              <span className="text-sm font-medium">Joint ownership</span>
            </div>
            <h2 className="text-2xl font-semibold sm:text-3xl">
              {data?.meta.total ?? 0} co-owned propert
              {(data?.meta.total ?? 0) === 1 ? 'y' : 'ies'}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-100/90">
              Properties shared by multiple owners with a visual breakdown of
              each partner&apos;s share.
            </p>
          </div>
          {!isLoading && data?.data.length ? (
            <div className="flex gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
                <p className="text-xs text-brand-100">Owners on page</p>
                <p className="text-xl font-semibold">{stats.ownerTotal}</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
                <p className="text-xs text-brand-100">Fully allocated</p>
                <p className="text-xl font-semibold">{stats.fullyAllocated}</p>
              </div>
            </div>
          ) : null}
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
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="rounded-2xl border border-dashed border-slate-200 px-6 py-16 text-center dark:border-slate-700">
          <UserRound className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-700 dark:text-slate-300">
            No co-owned properties yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Allocate a property to more than one owner to see joint ownership
            here.
          </p>
          <Link
            href="/dashboard/properties/ownership/allocation"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
          >
            Go to property allocation
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {data.data.map((item, index) => (
              <CoOwnershipPropertyCard
                key={item.propertyId}
                item={item}
                index={index}
              />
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
