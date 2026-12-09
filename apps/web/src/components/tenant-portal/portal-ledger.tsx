'use client';

import { cn, DatePicker, SearchableSelect } from '@saas/ui';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';

export function useLedgerControls() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, from, to, status]);

  function reset() {
    setQuery('');
    setDebouncedQuery('');
    setFrom('');
    setTo('');
    setStatus('');
    setPage(1);
  }

  return {
    query,
    setQuery,
    debouncedQuery,
    from,
    setFrom,
    to,
    setTo,
    status,
    setStatus,
    page,
    setPage,
    pageSize: 8,
    reset,
  };
}

export function ledgerView(page: number, pageSize: number, total: number) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
  const safe = Math.min(Math.max(page, 1), pageCount);
  const rangeStart = total ? (safe - 1) * pageSize + 1 : 0;
  return {
    page: safe,
    pageCount,
    total,
    rangeStart,
    rangeEnd: Math.min(safe * pageSize, total),
  };
}

export function SummaryCards({
  items,
}: {
  items: { label: string; value: string; hint?: string }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <article
          key={item.label}
          className="min-w-0 rounded-[24px] border border-line bg-paper px-4 py-4"
        >
          <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
            {item.label}
          </p>
          <p className="mt-2 truncate font-serif text-xl text-ink sm:text-2xl">
            {item.value}
          </p>
          {item.hint ? (
            <p className="mt-1 truncate text-xs text-muted">{item.hint}</p>
          ) : null}
        </article>
      ))}
    </div>
  );
}

const fieldClass =
  'h-10 rounded-full border border-line bg-paper px-3 text-sm text-ink outline-none placeholder:text-muted focus-visible:border-orange';

export function LedgerCard({
  title,
  lede,
  action,
  controls,
  view,
  statusOptions,
  mobile,
  children,
}: {
  title: string;
  lede: string;
  action?: ReactNode;
  controls: ReturnType<typeof useLedgerControls>;
  view: ReturnType<typeof ledgerView>;
  statusOptions: { value: string; label: string }[];
  mobile?: ReactNode;
  children: ReactNode;
}) {
  const pages = pageList(view.page, view.pageCount);

  return (
    <section className="min-w-0 overflow-hidden rounded-[28px] border border-line bg-paper shadow-[0_18px_50px_-32px_rgba(41,37,36,0.45)]">
      <div className="flex flex-col gap-4 border-b border-line px-4 py-5 sm:px-5 lg:flex-row lg:items-start">
        <div className="min-w-0 lg:max-w-sm">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-muted">{lede}</p>
        </div>
        <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-1 xl:flex-wrap xl:justify-end">
          <label className="relative sm:col-span-2 xl:w-52">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              value={controls.query}
              onChange={(event) => controls.setQuery(event.target.value)}
              placeholder="Search"
              className={cn(fieldClass, 'w-full pr-3 pl-9')}
            />
          </label>
          <DatePicker
            ariaLabel="From date"
            value={controls.from}
            onChange={controls.setFrom}
            placeholder="From"
            max={controls.to || undefined}
          />
          <DatePicker
            ariaLabel="To date"
            value={controls.to}
            onChange={controls.setTo}
            placeholder="To"
            min={controls.from || undefined}
          />
          <SearchableSelect
            ariaLabel="Status"
            searchable={false}
            value={controls.status}
            onChange={controls.setStatus}
            options={statusOptions}
            placeholder={statusOptions[0]?.label ?? 'Status'}
          />
          <button
            type="button"
            onClick={controls.reset}
            className="h-10 rounded-full border border-line px-4 text-sm font-semibold text-ink-soft hover:bg-cream"
          >
            Reset
          </button>
          <div className="sm:col-span-2 xl:col-span-1">{action}</div>
        </div>
      </div>
      {mobile ? <div className="md:hidden">{mobile}</div> : null}
      <div
        className={
          mobile ? 'hidden overflow-x-auto md:block' : 'overflow-x-auto'
        }
      >
        {children}
      </div>
      <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1">
          <PageButton
            label="Previous page"
            disabled={view.page <= 1}
            onClick={() => controls.setPage(view.page - 1)}
          >
            <ChevronLeft className="size-4" />
          </PageButton>
          {pages.map((item, index) =>
            item === '…' ? (
              <span key={`gap-${index}`} className="px-1 text-sm text-muted">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => controls.setPage(item)}
                className={cn(
                  'grid size-9 place-items-center rounded-full text-sm font-semibold',
                  item === view.page
                    ? 'bg-orange text-white'
                    : 'text-ink-soft hover:bg-cream',
                )}
              >
                {item}
              </button>
            ),
          )}
          <PageButton
            label="Next page"
            disabled={view.page >= view.pageCount}
            onClick={() => controls.setPage(view.page + 1)}
          >
            <ChevronRight className="size-4" />
          </PageButton>
        </div>
        <p className="text-sm text-muted">
          Showing {view.rangeStart} to {view.rangeEnd} of {view.total} entries
        </p>
      </div>
    </section>
  );
}

function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full border border-line text-ink-soft hover:bg-cream disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function pageList(page: number, count: number): Array<number | '…'> {
  if (count <= 6) {
    return Array.from({ length: count }, (_, index) => index + 1);
  }
  const items: Array<number | '…'> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(count - 1, page + 1);
  if (start > 2) items.push('…');
  for (let value = start; value <= end; value += 1) items.push(value);
  if (end < count - 1) items.push('…');
  items.push(count);
  return items;
}

export function ledgerTableClass() {
  return 'w-full min-w-[720px] border-collapse text-left text-sm';
}

export function SerialHead() {
  return <th className="w-14 px-5 py-3 font-medium">S/N</th>;
}

export function SerialCell({ value }: { value: number }) {
  return <td className="px-5 py-3.5 text-muted tabular-nums">{value}</td>;
}

export function StatusPill({
  tone,
  children,
}: {
  tone: 'success' | 'warning' | 'danger' | 'muted' | 'progress';
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold',
        tone === 'success' && 'bg-emerald-50 text-emerald-700',
        tone === 'warning' && 'bg-amber-50 text-amber-700',
        tone === 'danger' && 'bg-orange-soft text-orange-deep',
        tone === 'progress' && 'bg-[#fff4df] text-[#9a6700]',
        tone === 'muted' && 'bg-cream-deep text-ink-soft',
      )}
    >
      {children}
    </span>
  );
}

export function RowAction({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-xl bg-orange-soft text-orange transition hover:bg-orange hover:text-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}
