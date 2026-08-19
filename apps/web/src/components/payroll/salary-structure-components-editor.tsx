'use client';

import { Button, Checkbox, Input } from '@saas/ui';

export type SalaryComponentRow = {
  id: string;
  name: string;
  componentType: 'allowance' | 'deduction';
  calcMethod: 'fixed' | 'percent_gross' | 'percent_basic';
  value: string;
  taxable: boolean;
};

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

export function createSalaryComponentRow(
  overrides: Partial<Omit<SalaryComponentRow, 'id'>> = {},
): SalaryComponentRow {
  return {
    id: crypto.randomUUID(),
    name: '',
    componentType: 'allowance',
    calcMethod: 'percent_gross',
    value: '0',
    taxable: true,
    ...overrides,
  };
}

export function SalaryStructureComponentsEditor({
  components,
  onChange,
  layout = 'stacked',
}: {
  components: SalaryComponentRow[];
  onChange: (next: SalaryComponentRow[]) => void;
  layout?: 'stacked' | 'grid';
}) {
  function updateRow(id: string, patch: Partial<SalaryComponentRow>) {
    onChange(
      components.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function removeRow(id: string) {
    onChange(components.filter((row) => row.id !== id));
  }

  return (
    <div className="space-y-3">
      {components.map((component) => (
        <div
          key={component.id}
          className={
            layout === 'grid'
              ? 'grid gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700 md:grid-cols-6'
              : 'grid gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700'
          }
        >
          <Input
            placeholder="Name"
            value={component.name}
            onChange={(event) =>
              updateRow(component.id, { name: event.target.value })
            }
          />
          <div
            className={
              layout === 'grid' ? 'contents' : 'grid gap-2 md:grid-cols-3'
            }
          >
            <select
              className={selectClass}
              value={component.componentType}
              onChange={(event) =>
                updateRow(component.id, {
                  componentType: event.target
                    .value as SalaryComponentRow['componentType'],
                })
              }
            >
              <option value="allowance">Allowance</option>
              <option value="deduction">Deduction</option>
            </select>
            <select
              className={selectClass}
              value={component.calcMethod}
              onChange={(event) =>
                updateRow(component.id, {
                  calcMethod: event.target
                    .value as SalaryComponentRow['calcMethod'],
                })
              }
            >
              <option value="percent_gross">% of Gross</option>
              {layout === 'grid' ? (
                <option value="percent_basic">% of Basic</option>
              ) : null}
              <option value="fixed">Fixed (₦)</option>
            </select>
            <Input
              type="number"
              placeholder="1 or 5000"
              value={component.value}
              onChange={(event) =>
                updateRow(component.id, { value: event.target.value })
              }
            />
          </div>
          <label
            className={
              layout === 'grid'
                ? 'flex items-center gap-2 text-sm'
                : 'flex items-center gap-2 text-sm'
            }
          >
            <Checkbox
              checked={component.taxable}
              onChange={(event) =>
                updateRow(component.id, { taxable: event.target.checked })
              }
            />
            Taxable
          </label>
          {layout === 'grid' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => removeRow(component.id)}
            >
              Remove
            </Button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function serializeSalaryComponents(components: SalaryComponentRow[]) {
  return components.map((component, index) => ({
    name: component.name,
    componentType: component.componentType,
    calcMethod: component.calcMethod,
    value: component.calcMethod.startsWith('percent')
      ? Number(component.value) / 100
      : Number(component.value),
    taxable: component.taxable,
    sortOrder: index,
  }));
}
