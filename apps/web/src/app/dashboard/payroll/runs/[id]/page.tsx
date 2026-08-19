'use client';

import { ApiError } from '@saas/api-client';
import {
  useApprovePayrollRun,
  useCancelPayrollRun,
  useHasAccountingAddon,
  usePayPayrollRun,
  usePayrollRun,
  useProcessPayrollRun,
} from '@saas/hooks';
import {
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Table,
  Td,
  Th,
  showAlert,
} from '@saas/ui';
import { formatDisplayDate } from '@saas/ui';
import Link from 'next/link';
import { use } from 'react';
import { PayrollAddonGate } from '../../../../../components/payroll/payroll-addon-gate';
import { PayrollRunStatusBadge } from '../../../../../components/payroll/payroll-shared';
import { formatPayPeriod } from '../../../../../lib/payroll-format';

export default function PayrollRunDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: run, isLoading } = usePayrollRun(id, true);
  const { hasAccounting } = useHasAccountingAddon(true);
  const processRun = useProcessPayrollRun();
  const approveRun = useApprovePayrollRun();
  const payRun = usePayPayrollRun();
  const cancelRun = useCancelPayrollRun();

  const period = run
    ? formatPayPeriod(run.periodStart, run.periodEnd)
    : null;

  async function handleCancel(actionLabel: 'decline' | 'cancel') {
    if (!run) return;

    const confirmed = window.confirm(
      actionLabel === 'decline'
        ? 'Decline this payroll run? Generated payslips and totals will be removed.'
        : 'Cancel this payroll run? Generated payslips and totals will be removed.',
    );
    if (!confirmed) return;

    try {
      await cancelRun.mutateAsync(run.id);
      showAlert({
        type: 'success',
        message:
          actionLabel === 'decline'
            ? 'Payroll run declined.'
            : 'Payroll run cancelled.',
      });
    } catch (error) {
      showAlert({
        type: 'error',
        message:
          error instanceof ApiError
            ? error.message
            : `Could not ${actionLabel} payroll run`,
      });
    }
  }

  return (
    <PayrollAddonGate
      title={run?.label ?? run?.description ?? 'Payroll Run'}
      description={period ? `${period.month} · ${period.range}` : 'Run details'}
    >
      <div className="mb-4 flex justify-between gap-3">
        <PayrollRunStatusBadge status={run?.status ?? 'draft'} />
        <Link
          href="/dashboard/payroll/runs"
          className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
        >
          Back to runs
        </Link>
      </div>

      {isLoading || !run ? (
        <p className="text-sm text-slate-500">Loading run…</p>
      ) : (
        <>
          {hasAccounting &&
          run.status === 'paid' &&
          !run.journalPosted &&
          !run.postedToGl ? (
            <Card className="mb-6 border-amber-200 bg-amber-50/80 dark:border-amber-900/40 dark:bg-amber-950/20">
              <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-amber-900 dark:text-amber-200">
                    Ready for general ledger posting
                  </p>
                  <p className="mt-1 text-sm text-amber-800/80 dark:text-amber-300/80">
                    This payroll run is paid. Post it from accounting pending
                    postings to create the salary expense and liability entries.
                  </p>
                </div>
                <Link href="/dashboard/accounting/postings?sourceType=payroll_run">
                  <Button type="button" variant="outline">
                    Open pending postings
                  </Button>
                </Link>
              </CardBody>
            </Card>
          ) : null}

          {run.journalPosted && run.journalEntryNumber ? (
            <Card className="mb-6 border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <CardBody className="text-sm text-emerald-800 dark:text-emerald-300">
                Posted to ledger as journal entry{' '}
                <span className="font-semibold">{run.journalEntryNumber}</span>.
              </CardBody>
            </Card>
          ) : null}

          <Card className="mb-6">
            <CardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div>
                <p className="text-xs uppercase text-slate-500">Pay date</p>
                <p className="font-medium">{formatDisplayDate(run.payDate)}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Employees</p>
                <p className="font-medium">{run.employeeCount}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Total gross</p>
                <CurrencyDisplay amount={run.totalGross} currency="NGN" />
              </div>
              <div>
                <p className="text-xs uppercase text-slate-500">Total net</p>
                <p className="font-medium text-emerald-600">
                  <CurrencyDisplay amount={run.totalNet} currency="NGN" />
                </p>
              </div>
              <div className="md:col-span-2 xl:col-span-4 flex flex-wrap gap-2">
                {run.status === 'draft' ? (
                  <>
                    <Button
                      type="button"
                      disabled={processRun.isPending || cancelRun.isPending}
                      onClick={() => void processRun.mutateAsync(run.id)}
                    >
                      Process payroll
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={processRun.isPending || cancelRun.isPending}
                      onClick={() => void handleCancel('cancel')}
                    >
                      Cancel
                    </Button>
                  </>
                ) : null}
                {run.status === 'processed' ? (
                  <>
                    <Button
                      type="button"
                      disabled={approveRun.isPending || cancelRun.isPending}
                      onClick={() => void approveRun.mutateAsync(run.id)}
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={approveRun.isPending || cancelRun.isPending}
                      onClick={() => void handleCancel('decline')}
                    >
                      Decline
                    </Button>
                  </>
                ) : null}
                {run.status === 'approved' ? (
                  <>
                    <Button
                      type="button"
                      disabled={payRun.isPending || cancelRun.isPending}
                      onClick={() => void payRun.mutateAsync(run.id)}
                    >
                      Mark paid
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={payRun.isPending || cancelRun.isPending}
                      onClick={() => void handleCancel('cancel')}
                    >
                      Cancel
                    </Button>
                  </>
                ) : null}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h3 className="mb-4 font-semibold">Payslips</h3>
              <Table>
                <thead>
                  <tr>
                    <Th>Employee</Th>
                    <Th>Gross</Th>
                    <Th>PAYE</Th>
                    <Th>Pension</Th>
                    <Th>NHF</Th>
                    <Th>NHIS</Th>
                    <Th>Net</Th>
                  </tr>
                </thead>
                <tbody>
                  {run.payslips.length ? (
                    run.payslips.map((payslip) => (
                      <tr key={payslip.id}>
                        <Td>
                          <div className="font-medium">{payslip.employeeName}</div>
                          <div className="text-xs text-slate-500">
                            {payslip.employeeNumber ?? '—'}
                          </div>
                        </Td>
                        <Td>
                          <CurrencyDisplay
                            amount={payslip.grossAmount}
                            currency={payslip.currency}
                          />
                        </Td>
                        <Td className="text-rose-600">
                          <CurrencyDisplay
                            amount={payslip.payeAmount}
                            currency={payslip.currency}
                          />
                        </Td>
                        <Td>
                          <CurrencyDisplay
                            amount={payslip.pensionEmployee}
                            currency={payslip.currency}
                          />
                        </Td>
                        <Td>
                          <CurrencyDisplay
                            amount={payslip.nhfAmount}
                            currency={payslip.currency}
                          />
                        </Td>
                        <Td>
                          <CurrencyDisplay
                            amount={payslip.nhisAmount}
                            currency={payslip.currency}
                          />
                        </Td>
                        <Td className="text-emerald-600">
                          <CurrencyDisplay
                            amount={payslip.netAmount}
                            currency={payslip.currency}
                          />
                        </Td>
                      </tr>
                    ))
                  ) : (
                    <EmptyRow colSpan={7}>
                      No payslips yet. Process this run to generate payslips.
                    </EmptyRow>
                  )}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </>
      )}
    </PayrollAddonGate>
  );
}
