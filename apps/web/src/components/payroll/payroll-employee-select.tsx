'use client';

import { usePayrollEmployees } from '@saas/hooks';
import { Label, SearchableSelect } from '@saas/ui';
import { useMemo } from 'react';

export function PayrollEmployeeSelect({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (employeeId: string) => void;
  disabled?: boolean;
}) {
  const { data, isLoading, isError } = usePayrollEmployees(
    { page: 1, limit: 100 },
    true,
  );

  const options = useMemo(
    () =>
      (data?.data ?? []).map((employee) => ({
        value: employee.id,
        label: `${employee.firstName} ${employee.lastName}`.trim(),
        description: [
          employee.employeeNumber,
          employee.departmentName,
          employee.jobTitle,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    [data],
  );

  return (
    <div>
      <Label>Employee</Label>
      <SearchableSelect
        value={value}
        onChange={onChange}
        options={options}
        disabled={disabled || isLoading}
        placeholder="Select employee…"
        searchPlaceholder="Search by name or staff ID…"
        emptyMessage={
          isError
            ? 'Could not load employees'
            : isLoading
              ? 'Loading employees…'
              : 'No active employees found. Add employees in HR first.'
        }
      />
      {!isLoading && !isError && options.length === 0 ? (
        <p className="mt-2 text-sm text-amber-600">
          No active employees yet. Create employees under HR → Employees.
        </p>
      ) : null}
    </div>
  );
}
