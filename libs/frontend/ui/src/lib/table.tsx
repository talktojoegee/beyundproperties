import type { ReactNode, TdHTMLAttributes } from 'react';
import { cn } from './utils';

export function Table({
  children,
  bordered = false,
  striped = false,
  className,
}: {
  children: React.ReactNode;
  bordered?: boolean;
  striped?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-x-auto',
        bordered && 'rounded-xl border border-slate-200 dark:border-slate-700',
        className,
      )}
    >
      <table
        className={cn(
          'w-full border-collapse text-left text-sm',
          striped &&
            '[&_tbody>tr:nth-child(odd)]:bg-slate-50/90 dark:[&_tbody>tr:nth-child(odd)]:bg-slate-800/40',
          '[&_tbody>tr]:transition-colors [&_tbody>tr:hover_td]:bg-brand-50/70 dark:[&_tbody>tr:hover_td]:bg-brand-950/30',
          bordered &&
            '[&_th]:border [&_td]:border [&_th]:border-slate-200 [&_td]:border-slate-200 dark:[&_th]:border-slate-700 dark:[&_td]:border-slate-700 [&_thead_th]:bg-slate-100/90 dark:[&_thead_th]:bg-slate-800/80',
        )}
      >
        {children}
      </table>
    </div>
  );
}

export function Th({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        'border-b border-white/30 bg-white/30 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 backdrop-blur-sm dark:border-white/5 dark:bg-white/5 dark:text-slate-400',
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & { children?: ReactNode }) {
  return (
    <td
      className={cn(
        'border-b border-white/20 px-4 py-3 text-slate-700 transition-colors dark:border-white/5 dark:text-slate-300',
        className,
      )}
      {...props}
    >
      {children}
    </td>
  );
}

export function rowNumber(
  page: number,
  pageSize: number,
  index: number,
): number {
  return (page - 1) * pageSize + index + 1;
}

export function SerialTh({ className }: { className?: string }) {
  return <Th className={cn('w-12 text-center', className)}>#</Th>;
}

export function SerialTd({
  page = 1,
  pageSize,
  limit,
  index,
  className,
}: {
  page?: number;
  pageSize?: number;
  /** @deprecated Prefer `pageSize`. Kept for call-site compatibility. */
  limit?: number;
  index: number;
  className?: string;
}) {
  const size = pageSize ?? limit ?? 20;
  return (
    <Td
      className={cn('w-12 text-center tabular-nums text-slate-400', className)}
    >
      {rowNumber(page, size, index)}
    </Td>
  );
}

export function EmptyRow({
  colSpan,
  message,
}: {
  colSpan: number;
  message: string;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-4 py-10 text-center text-sm text-slate-400"
      >
        {message}
      </td>
    </tr>
  );
}
