'use client';

import { usePayrollGlAccounts } from '@saas/hooks';
import { Label, SearchableSelect } from '@saas/ui';
import { useMemo } from 'react';

export function PayrollGlAccountSelect({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (label: string) => void;
  disabled?: boolean;
}) {
  const { data: accounts, isLoading, isError } = usePayrollGlAccounts(true);

  const options = useMemo(
    () =>
      (accounts ?? []).map((account) => ({
        value: account.label,
        label: account.label,
        description: account.type.replace(/_/g, ' '),
      })),
    [accounts],
  );

  return (
    <div>
      <Label>{label}</Label>
      <SearchableSelect
        value={value}
        onChange={onChange}
        options={options}
        disabled={disabled || isLoading}
        placeholder="Select account…"
        searchPlaceholder="Search by code or name…"
        emptyMessage={
          isError
            ? 'Could not load chart of accounts'
            : isLoading
              ? 'Loading accounts…'
              : 'No accounts found'
        }
      />
    </div>
  );
}
