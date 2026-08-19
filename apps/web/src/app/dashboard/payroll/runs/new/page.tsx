'use client';

import { useCreatePayrollRun, useSimulatePaye } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { Button, Card, CardBody, Input, Label } from '@saas/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../../components/payroll/payroll-addon-gate';
import { TaxSimulatorCard } from '../../../../../components/payroll/payroll-shared';

function monthToRange(yyyyMm: string) {
  const [year, month] = yyyyMm.split('-').map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);
  const toDate = (value: Date) => value.toISOString().slice(0, 10);
  return {
    periodStart: toDate(start),
    periodEnd: toDate(end),
    payDate: toDate(end),
    label: start.toLocaleString('en-GB', { month: 'long', year: 'numeric' }),
  };
}

export default function NewPayrollRunPage() {
  const router = useRouter();
  const createRun = useCreatePayrollRun();
  const simulatePaye = useSimulatePaye();
  const [payPeriod, setPayPeriod] = useState(
    new Date().toISOString().slice(0, 7),
  );
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [basic, setBasic] = useState('200000');
  const [allowances, setAllowances] = useState('100000');
  const [simResult, setSimResult] = useState<{
    monthlyPaye: number;
    monthlyNetPay: number;
    monthlyGross: number;
  } | null>(null);

  async function handleCreate() {
    setError(null);
    try {
      const range = monthToRange(payPeriod);
      const run = await createRun.mutateAsync({
        ...range,
        description: description.trim() || `${range.label} Payroll`,
        notes: notes.trim() || undefined,
      });
      router.push(`/dashboard/payroll/runs/${run.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create run');
    }
  }

  async function handleSimulate() {
    const result = await simulatePaye.mutateAsync({
      basicSalary: Number(basic),
      otherAllowances: Number(allowances),
    });
    setSimResult(result.breakdown);
  }

  return (
    <PayrollAddonGate
      title="New Payroll Run"
      description="Set up a payroll period — processing happens after creation"
    >
      <div className="mb-4 flex justify-end">
        <Link
          href="/dashboard/payroll/runs"
          className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
        >
          Back
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardBody className="space-y-4">
            <h3 className="font-semibold">Payroll Run Details</h3>
            <div>
              <Label htmlFor="payPeriod">Pay Period *</Label>
              <Input
                id="payPeriod"
                type="month"
                value={payPeriod}
                onChange={(event) => setPayPeriod(event.target.value)}
              />
              <p className="mt-1 text-xs text-slate-500">
                Format: YYYY-MM, e.g. 2026-04
              </p>
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="e.g. April 2026 Payroll"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <textarea
                id="notes"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
                rows={4}
                placeholder="Internal notes…"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
              Creating a run does <strong>not</strong> process payroll immediately.
              After creating, use the <strong>Process</strong> button to calculate all
              employee salaries.
            </div>
            <div className="flex justify-end gap-3">
              <Link
                href="/dashboard/payroll/runs"
                className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
              >
                Cancel
              </Link>
              <Button
                type="button"
                disabled={createRun.isPending}
                onClick={() => void handleCreate()}
              >
                {createRun.isPending ? 'Creating…' : 'Create Run'}
              </Button>
            </div>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          </CardBody>
        </Card>

        <TaxSimulatorCard
          basic={basic}
          allowances={allowances}
          onBasicChange={setBasic}
          onAllowancesChange={setAllowances}
          onCalculate={() => void handleSimulate()}
          isPending={simulatePaye.isPending}
          result={simResult}
        />
      </div>
    </PayrollAddonGate>
  );
}
