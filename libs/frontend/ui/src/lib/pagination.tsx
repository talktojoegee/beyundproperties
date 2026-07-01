import { ReactNode } from 'react';
import { Button } from './button';
import { cn } from './utils';

export interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize = 20,
  onPageChange,
  className,
}: PaginationProps) {
  const start = (page - 1) * pageSize + 1;
  const end = total ? Math.min(page * pageSize, total) : page * pageSize;

  if (totalPages <= 1) {
    if (total === undefined) {
      return null;
    }

    return (
      <div
        className={cn(
          'flex border-t border-slate-200 px-4 py-3 dark:border-slate-700',
          className,
        )}
      >
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {total === 0 ? 'No results' : `Showing ${start}-${end} of ${total}`}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700',
        className,
      )}
    >
      <p className="text-sm text-slate-500">
        {total !== undefined
          ? `Showing ${start}-${end} of ${total}`
          : `Page ${page} of ${totalPages}`}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="px-2 text-sm tabular-nums text-slate-600 dark:text-slate-300">
          {page} / {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function PaginationSummary({
  page,
  pageSize,
  total,
  noun = 'items',
}: {
  page: number;
  pageSize: number;
  total: number;
  noun?: string;
}) {
  if (total === 0) {
    return <span>0 {noun}</span>;
  }

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <span>
      {start}-{end} of {total} {noun}
    </span>
  );
}
