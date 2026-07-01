'use client';

import type { LeaveBalanceDto } from '@saas/types';
import { cn, SerialTd, SerialTh } from '@saas/ui';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

type EmployeeBalanceGroup = {
  employeeId: string;
  employeeName: string;
  totalAllocated: number;
  totalUsed: number;
  totalRemaining: number;
  balances: LeaveBalanceDto[];
};

function groupBalancesByEmployee(
  balances: LeaveBalanceDto[],
): EmployeeBalanceGroup[] {
  const map = new Map<string, EmployeeBalanceGroup>();

  for (const balance of balances) {
    const existing = map.get(balance.employeeId) ?? {
      employeeId: balance.employeeId,
      employeeName: balance.employeeName,
      totalAllocated: 0,
      totalUsed: 0,
      totalRemaining: 0,
      balances: [],
    };

    existing.totalAllocated += balance.allocatedDays;
    existing.totalUsed += balance.usedDays;
    existing.totalRemaining += balance.remainingDays;
    existing.balances.push(balance);
    map.set(balance.employeeId, existing);
  }

  return [...map.values()].sort((a, b) =>
    a.employeeName.localeCompare(b.employeeName),
  );
}

export function LeaveBalancesTable({
  balances,
  isLoading,
}: {
  balances: LeaveBalanceDto[];
  isLoading?: boolean;
}) {
  const groups = useMemo(() => groupBalancesByEmployee(balances), [balances]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  function toggleExpanded(employeeId: string) {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(employeeId)) {
        next.delete(employeeId);
      } else {
        next.add(employeeId);
      }
      return next;
    });
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading balances…
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        No leave balances available
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
          <thead>
            <tr className="bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/50">
              <SerialTh />
              <th className="w-12 px-4 py-3" />
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3 text-right">Total allocated</th>
              <th className="px-4 py-3 text-right">Total used</th>
              <th className="px-4 py-3 text-right">Total remaining</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {groups.map((group, index) => {
              const expanded = expandedIds.has(group.employeeId);

              return (
                <EmployeeBalanceRows
                  key={group.employeeId}
                  group={group}
                  index={index}
                  expanded={expanded}
                  onToggle={() => toggleExpanded(group.employeeId)}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmployeeBalanceRows({
  group,
  index,
  expanded,
  onToggle,
}: {
  group: EmployeeBalanceGroup;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        className={cn(
          'cursor-pointer transition-colors hover:bg-brand-50/50 dark:hover:bg-brand-950/20',
          expanded && 'bg-brand-50/30 dark:bg-brand-950/10',
        )}
        onClick={onToggle}
      >
        <SerialTd index={index} page={1} />
        <td className="px-4 py-3">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggle();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-brand-600 dark:hover:bg-slate-800"
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} leave details for ${group.employeeName}`}
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        </td>
        <td className="px-4 py-3">
          <p className="font-medium text-slate-900 dark:text-slate-100">
            {group.employeeName}
          </p>
          <p className="text-xs text-slate-500">
            {group.balances.length} leave type
            {group.balances.length === 1 ? '' : 's'}
          </p>
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-200">
          {group.totalAllocated}
        </td>
        <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-200">
          {group.totalUsed}
        </td>
        <td className="px-4 py-3 text-right tabular-nums font-semibold text-brand-700 dark:text-brand-300">
          {group.totalRemaining}
        </td>
      </tr>
      {expanded
        ? group.balances.map((balance) => (
            <tr
              key={`${group.employeeId}-${balance.leaveType}`}
              className="bg-slate-50/60 dark:bg-slate-800/30"
            >
              <td className="px-4 py-2" />
              <td className="px-4 py-2" />
              <td className="px-4 py-2 pl-10 text-sm text-slate-600 dark:text-slate-300">
                {balance.leaveType}
              </td>
              <td className="px-4 py-2 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
                {balance.allocatedDays}
              </td>
              <td className="px-4 py-2 text-right text-sm tabular-nums text-slate-600 dark:text-slate-300">
                {balance.usedDays}
              </td>
              <td className="px-4 py-2 text-right text-sm tabular-nums font-medium text-slate-700 dark:text-slate-200">
                {balance.remainingDays}
              </td>
            </tr>
          ))
        : null}
    </>
  );
}
