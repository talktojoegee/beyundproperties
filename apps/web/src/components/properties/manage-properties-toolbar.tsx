'use client';

import { Button, cn, Input, SearchableSelect } from '@saas/ui';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';

export type ManagePropertiesView = 'grid' | 'table';

export function ManagePropertiesToolbar({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  filtersOpen,
  onToggleFilters,
  activeFilterCount,
  statusOptions,
  kindOptions,
  categoryOptions,
  estateOptions,
  status,
  kind,
  category,
  estateId,
  onStatusChange,
  onKindChange,
  onCategoryChange,
  onEstateChange,
  onResetFilters,
  view,
  onViewChange,
  total,
}: {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (event: React.FormEvent) => void;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
  statusOptions: Array<{ value: string; label: string }>;
  kindOptions: Array<{ value: string; label: string }>;
  categoryOptions: Array<{ value: string; label: string }>;
  estateOptions: Array<{ value: string; label: string }>;
  status: string;
  kind: string;
  category: string;
  estateId: string;
  onStatusChange: (value: string) => void;
  onKindChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onEstateChange: (value: string) => void;
  onResetFilters: () => void;
  view: ManagePropertiesView;
  onViewChange: (view: ManagePropertiesView) => void;
  total: number;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/50">
      <form onSubmit={onSearchSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              placeholder="Search by code, title, city, or address…"
              value={searchInput}
              onChange={(e) => onSearchInputChange(e.target.value)}
              className="h-11 rounded-xl border-slate-200/90 bg-slate-50/50 pl-10 dark:border-white/10 dark:bg-slate-950/40"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" className="rounded-xl px-5">
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={onToggleFilters}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 ? (
                <span className="ml-1 rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              ) : null}
            </Button>
            <div
              className="flex rounded-xl border border-slate-200 p-0.5 dark:border-white/10"
              role="group"
              aria-label="View mode"
            >
              <button
                type="button"
                onClick={() => onViewChange('grid')}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition',
                  view === 'grid'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
                title="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewChange('table')}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg transition',
                  view === 'table'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
                title="Table view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {filtersOpen ? (
          <div className="grid gap-3 border-t border-slate-100 pt-3 dark:border-white/5 sm:grid-cols-2 xl:grid-cols-4">
            <SearchableSelect
              options={statusOptions}
              value={status}
              onChange={onStatusChange}
              placeholder="All statuses"
            />
            <SearchableSelect
              options={kindOptions}
              value={kind}
              onChange={onKindChange}
              placeholder="All types"
            />
            <SearchableSelect
              options={categoryOptions}
              value={category}
              onChange={onCategoryChange}
              placeholder="All categories"
            />
            {estateOptions.length > 1 ? (
              <SearchableSelect
                options={estateOptions}
                value={estateId}
                onChange={onEstateChange}
                placeholder="All estates"
              />
            ) : null}
            {activeFilterCount > 0 ? (
              <div className="flex items-center sm:col-span-2 xl:col-span-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-slate-500"
                  onClick={onResetFilters}
                >
                  <X className="h-4 w-4" />
                  Clear all filters
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </form>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {total}
        </span>{' '}
        {total === 1 ? 'property' : 'properties'} in your portfolio
      </p>
    </section>
  );
}
