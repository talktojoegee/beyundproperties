'use client';

import { ApiError } from '@saas/api-client';
import {
  useApprovePayrollRun,
  useCancelPayrollRun,
  usePayPayrollRun,
  usePayrollRuns,
  useProcessPayrollRun,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Pagination,
  Table,
  Td,
  Th,
  showAlert,
} from '@saas/ui';
import Link from 'next/link';
import { Eye, Plus } from 'lucide-react';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';
import { PayrollRunStatusBadge } from '../../../../components/payroll/payroll-shared';
import { formatPayPeriod } from '../../../../lib/payroll-format';

const PAGE_SIZE = 20;

export default function PayrollRunsPage() {
  const [page, setPage] = useState(1);
  const { data: runs, isLoading } = usePayrollRuns(
    { page, limit: PAGE_SIZE },
    true,
  );
  const processRun = useProcessPayrollRun();
  const approveRun = useApprovePayrollRun();
  const payRun = usePayPayrollRun();
  const cancelRun = useCancelPayrollRun();

  async function handleCancel(
    runId: string,
    actionLabel: 'decline' | 'cancel',
  ) {
    const confirmed = window.confirm(
      actionLabel === 'decline'
        ? 'Decline this payroll run? Generated payslips and totals will be removed.'
        : 'Cancel this payroll run? Generated payslips and totals will be removed.',
    );
    if (!confirmed) return;

    try {
      await cancelRun.mutateAsync(runId);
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
      title="Payroll Runs"
      description="Create and manage monthly payroll batches"
    >
      <div className="mb-4 flex justify-end">
        <Link href="/dashboard/payroll/runs/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New Run
          </Button>
        </Link>
      </div>

      <Card>
        <CardBody>
          <Table>
            <thead>
              <tr>
                <Th>Period</Th>
                <Th>Employees</Th>
                <Th>Total Gross</Th>
                <Th>Total PAYE</Th>
                <Th>Total Net</Th>
                <Th>Status</Th>
                <Th>Posted</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8}>Loading payroll runs…</EmptyRow>
              ) : runs?.data.length ? (
                runs.data.map((run) => {
                  const period = formatPayPeriod(
                    run.periodStart,
                    run.periodEnd,
                  );
                  return (
                    <tr key={run.id}>
                      <Td>
                        <div className="font-semibold">{period.month}</div>
                        <div className="text-xs text-slate-500">
                          {period.range}
                        </div>
                      </Td>
                      <Td>
                        <Badge tone="blue">{run.employeeCount}</Badge>
                      </Td>
                      <Td>
                        <CurrencyDisplay
                          amount={run.totalGross}
                          currency="NGN"
                        />
                      </Td>
                      <Td className="text-rose-600">
                        <CurrencyDisplay
                          amount={run.totalPaye}
                          currency="NGN"
                        />
                      </Td>
                      <Td className="text-emerald-600">
                        <CurrencyDisplay amount={run.totalNet} currency="NGN" />
                      </Td>
                      <Td>
                        <PayrollRunStatusBadge status={run.status} />
                      </Td>
                      <Td>{run.postedToGl ? 'Yes' : '—'}</Td>
                      <Td>
                        <div className="flex gap-2">
                          <Link
                            href={`/dashboard/payroll/runs/${run.id}`}
                            className="inline-flex items-center rounded-xl border border-white/60 px-3 py-1.5 text-sm dark:border-white/10"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {run.status === 'draft' ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                  processRun.isPending || cancelRun.isPending
                                }
                                onClick={() =>
                                  void processRun.mutateAsync(run.id)
                                }
                              >
                                Process
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="danger"
                                disabled={
                                  processRun.isPending || cancelRun.isPending
                                }
                                onClick={() =>
                                  void handleCancel(run.id, 'cancel')
                                }
                              >
                                Cancel
                              </Button>
                            </>
                          ) : null}
                          {run.status === 'processed' ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                  approveRun.isPending || cancelRun.isPending
                                }
                                onClick={() =>
                                  void approveRun.mutateAsync(run.id)
                                }
                              >
                                Approve
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="danger"
                                disabled={
                                  approveRun.isPending || cancelRun.isPending
                                }
                                onClick={() =>
                                  void handleCancel(run.id, 'decline')
                                }
                              >
                                Decline
                              </Button>
                            </>
                          ) : null}
                          {run.status === 'approved' ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={
                                  payRun.isPending || cancelRun.isPending
                                }
                                onClick={() => void payRun.mutateAsync(run.id)}
                              >
                                Mark paid
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="danger"
                                disabled={
                                  payRun.isPending || cancelRun.isPending
                                }
                                onClick={() =>
                                  void handleCancel(run.id, 'cancel')
                                }
                              >
                                Cancel
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </Td>
                    </tr>
                  );
                })
              ) : (
                <EmptyRow colSpan={8}>
                  No payroll runs yet.{' '}
                  <Link
                    href="/dashboard/payroll/runs/new"
                    className="text-brand-600 underline"
                  >
                    Create your first run
                  </Link>
                </EmptyRow>
              )}
            </tbody>
          </Table>
          <Pagination
            page={runs?.meta.page ?? page}
            totalPages={runs?.meta.totalPages ?? 1}
            total={runs?.meta.total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </CardBody>
      </Card>
    </PayrollAddonGate>
  );
}
