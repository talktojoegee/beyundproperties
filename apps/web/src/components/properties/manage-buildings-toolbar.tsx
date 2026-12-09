'use client';

import { Button, cn, Input } from '@saas/ui';
import { LayoutGrid, List, Search } from 'lucide-react';

export type ManageBuildingsView = 'grid' | 'table';

export function ManageBuildingsToolbar({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  view,
  onViewChange,
  total,
}: {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (event: React.FormEvent) => void;
  view: ManageBuildingsView;
  onViewChange: (view: ManageBuildingsView) => void;
  total: number;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/50">
      <form
        onSubmit={onSearchSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            placeholder="Search by building, property, or code…"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            className="h-11 rounded-xl border-slate-200/90 bg-slate-50/50 pl-10 dark:border-white/10 dark:bg-slate-950/40"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" className="rounded-xl px-5">
            Search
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
      </form>
      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {total}
        </span>{' '}
        {total === 1 ? 'building' : 'buildings'} in your portfolio
      </p>
    </section>
  );
}
