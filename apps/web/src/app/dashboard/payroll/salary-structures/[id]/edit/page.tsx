'use client';

import {
  useSalaryStructure,
  useUpdateSalaryStructure,
} from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import {
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  Input,
  Label,
} from '@saas/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { PayrollAddonGate } from '../../../../../../components/payroll/payroll-addon-gate';
import {
  createSalaryComponentRow,
  SalaryComponentRow,
  SalaryStructureComponentsEditor,
  serializeSalaryComponents,
} from '../../../../../../components/payroll/salary-structure-components-editor';

const selectClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900';

export default function SalaryStructureFormPage({
  params,
}: {
  params: Promise<{ id?: string }>;
}) {
  const resolved = use(params);
  const isEdit = Boolean(resolved.id);
  const router = useRouter();
  const { data: structure } = useSalaryStructure(resolved.id ?? null, isEdit);
  const updateStructure = useUpdateSalaryStructure();

  const [effectiveDate, setEffectiveDate] = useState('');
  const [basicSalary, setBasicSalary] = useState('200000');
  const [notes, setNotes] = useState('');
  const [components, setComponents] = useState<SalaryComponentRow[]>([
    createSalaryComponentRow({
      name: 'Housing',
      calcMethod: 'percent_gross',
      value: '1',
    }),
  ]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!structure) return;
    setEffectiveDate(structure.effectiveDate);
    setBasicSalary(String(structure.basicSalary));
    setNotes(structure.notes ?? '');
    setComponents(
      structure.components.map((component) =>
        createSalaryComponentRow({
          name: component.name,
          componentType: component.componentType as SalaryComponentRow['componentType'],
          calcMethod: component.calcMethod as SalaryComponentRow['calcMethod'],
          value: String(
            component.calcMethod.startsWith('percent')
              ? component.value * 100
              : component.value,
          ),
          taxable: component.taxable,
        }),
      ),
    );
  }, [structure]);

  const grossPreview =
    Number(basicSalary || 0) *
    components
      .filter((component) => component.componentType === 'allowance')
      .filter((component) => component.calcMethod === 'percent_gross')
      .reduce((total, component) => total * (1 + Number(component.value || 0) / 100), 1) +
    components
      .filter(
        (component) =>
          component.componentType === 'allowance' &&
          component.calcMethod !== 'percent_gross',
      )
      .reduce((total, component) => total + Number(component.value || 0), 0);

  async function handleSubmit() {
    if (!resolved.id || !structure) return;
    setError(null);

    try {
      await updateStructure.mutateAsync({
        id: resolved.id,
        input: {
          employeeId: structure.employeeId,
          effectiveDate,
          basicSalary: Number(basicSalary),
          notes: notes || undefined,
          components: serializeSalaryComponents(components),
        },
      });
      router.push('/dashboard/payroll/salary-structures');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save structure');
    }
  }

  return (
    <PayrollAddonGate
      title={`Edit — ${structure?.employeeName ?? 'Salary Structure'}`}
      description="Define basic salary and pay components for an employee"
    >
      <div className="mb-4 flex justify-end">
        <Link
          href="/dashboard/payroll/salary-structures"
          className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
        >
          Back
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold">Basic Details</h3>
            <div>
              <Label>Employee</Label>
              <Input value={structure?.employeeName ?? ''} disabled />
            </div>
            <div>
              <Label>Effective Date</Label>
              <Input
                type="date"
                value={effectiveDate}
                onChange={(event) => setEffectiveDate(event.target.value)}
              />
            </div>
            <div>
              <Label>Basic Salary (₦)</Label>
              <Input
                type="number"
                placeholder="200000"
                value={basicSalary}
                onChange={(event) => setBasicSalary(event.target.value)}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <textarea
                className={selectClass}
                rows={3}
                placeholder="Optional notes about this structure…"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
            <div className="rounded-lg bg-sky-50 p-4 text-sm dark:bg-sky-950/30">
              <p>
                Basic:{' '}
                <CurrencyDisplay amount={Number(basicSalary || 0)} currency="NGN" />
              </p>
              <p>
                Gross:{' '}
                <CurrencyDisplay amount={grossPreview} currency="NGN" />
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Pay Components</h3>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setComponents((current) => [
                    ...current,
                    createSalaryComponentRow(),
                  ])
                }
              >
                + Add Allowance
              </Button>
            </div>

            <SalaryStructureComponentsEditor
              components={components}
              onChange={setComponents}
              layout="grid"
            />

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setComponents((current) => [
                  ...current,
                  createSalaryComponentRow({
                    componentType: 'deduction',
                    calcMethod: 'fixed',
                  }),
                ])
              }
            >
              Add Deduction
            </Button>
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <Link
          href="/dashboard/payroll/salary-structures"
          className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
        >
          Cancel
        </Link>
        <Button
          type="button"
          disabled={updateStructure.isPending}
          onClick={() => void handleSubmit()}
        >
          Update Structure
        </Button>
      </div>
      {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}
    </PayrollAddonGate>
  );
}
