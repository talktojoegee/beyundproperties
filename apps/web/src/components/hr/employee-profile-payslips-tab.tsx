'use client';

import {
  downloadHrEmployeePayslipPdf,
  useHrEmployeePayslips,
} from '@saas/hooks';
import type { HrEmployeeProfileDto, HrPayslipDto } from '@saas/types';
import {
  Button,
  Card,
  CardBody,
  Dialog,
  formatDisplayDate,
  Pagination,
  Table,
  Td,
  Th,
} from '@saas/ui';
import Link from 'next/link';
import { useState } from 'react';

function PremiumPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card className="border-dashed border-slate-200 dark:border-slate-700">
      <CardBody className="flex flex-col items-center justify-center py-14 text-center">
        <p className="font-medium text-slate-900 dark:text-slate-100">
          {title}
        </p>
        <p className="mt-2 max-w-md text-sm text-slate-500">{description}</p>
        <Link
          href="/dashboard/marketplace"
          className="mt-4 text-sm font-medium text-brand-600"
        >
          View in marketplace
        </Link>
      </CardBody>
    </Card>
  );
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function EmployeeProfilePayslipsTab({
  profile,
}: {
  profile: HrEmployeeProfileDto;
}) {
  const [page, setPage] = useState(1);
  const [selectedPayslip, setSelectedPayslip] = useState<HrPayslipDto | null>(
    null,
  );
  const [downloadingPayslipId, setDownloadingPayslipId] = useState<
    string | null
  >(null);
  const limit = 10;
  const { data, isLoading } = useHrEmployeePayslips(
    profile.id,
    { page, limit },
    profile.entitlements.payroll,
  );

  async function handleDownload(payslipId: string) {
    setDownloadingPayslipId(payslipId);
    try {
      await downloadHrEmployeePayslipPdf(profile.id, payslipId);
    } finally {
      setDownloadingPayslipId(null);
    }
  }

  if (!profile.entitlements.payroll) {
    return (
      <PremiumPlaceholder
        title="Payroll add-on required"
        description="Subscribe to Payroll to access payslips for this employee."
      />
    );
  }

  const rows = data?.data ?? [];
  const meta = data?.meta;

  return (
    <>
      <Card className="overflow-hidden border-slate-200/80 shadow-sm dark:border-slate-800">
        <CardBody className="p-0">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              Payslips
            </h3>
            <p className="text-sm text-slate-500">
              Payment history for this employee
            </p>
          </div>

          {isLoading ? (
            <p className="px-5 py-8 text-sm text-slate-500">Loading payslips…</p>
          ) : rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              No payslips yet.
            </p>
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>Period</Th>
                    <Th>Pay date</Th>
                    <Th>Gross</Th>
                    <Th>PAYE</Th>
                    <Th>Net</Th>
                    <Th>Status</Th>
                    <Th>Reference</Th>
                    <Th className="text-right">Action</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <Td className="whitespace-nowrap text-sm">
                        {formatDisplayDate(row.periodStart)} –{' '}
                        {formatDisplayDate(row.periodEnd)}
                      </Td>
                      <Td>{formatDisplayDate(row.payDate)}</Td>
                      <Td>{formatMoney(row.grossAmount, row.currency)}</Td>
                      <Td>
                        {formatMoney(row.payeAmount ?? 0, row.currency)}
                      </Td>
                      <Td className="font-medium">
                        {formatMoney(row.netAmount, row.currency)}
                      </Td>
                      <Td className="capitalize">{row.status}</Td>
                      <Td className="text-sm text-slate-500">
                        {row.reference ?? '—'}
                      </Td>
                      <Td className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedPayslip(row)}
                          >
                            View
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            loading={downloadingPayslipId === row.id}
                            disabled={Boolean(downloadingPayslipId)}
                            onClick={() => void handleDownload(row.id)}
                          >
                            Download PDF
                          </Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              {meta ? (
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  total={meta.total}
                  pageSize={meta.limit}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          )}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selectedPayslip)}
        onClose={() => setSelectedPayslip(null)}
        title="Payslip"
        description={
          selectedPayslip
            ? `${formatDisplayDate(selectedPayslip.periodStart)} – ${formatDisplayDate(
                selectedPayslip.periodEnd,
              )}`
            : undefined
        }
      >
        {selectedPayslip ? (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Employee
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                  {profile.firstName} {profile.lastName}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {profile.employeeNumber ?? profile.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Pay date
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                  {formatDisplayDate(selectedPayslip.payDate)}
                </p>
                <p className="mt-1 text-sm capitalize text-slate-500">
                  {selectedPayslip.status}
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                  Earnings
                </h4>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Gross pay</dt>
                    <dd className="font-medium">
                      {formatMoney(
                        selectedPayslip.grossAmount,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Net pay</dt>
                    <dd className="font-medium text-emerald-600">
                      {formatMoney(
                        selectedPayslip.netAmount,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                  Deductions
                </h4>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">PAYE</dt>
                    <dd>
                      {formatMoney(
                        selectedPayslip.payeAmount ?? 0,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Pension (employee)</dt>
                    <dd>
                      {formatMoney(
                        selectedPayslip.pensionEmployee ?? 0,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Pension (employer)</dt>
                    <dd>
                      {formatMoney(
                        selectedPayslip.pensionEmployer ?? 0,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">NHF</dt>
                    <dd>
                      {formatMoney(
                        selectedPayslip.nhfAmount ?? 0,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">NHIS</dt>
                    <dd>
                      {formatMoney(
                        selectedPayslip.nhisAmount ?? 0,
                        selectedPayslip.currency,
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Reference</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {selectedPayslip.reference ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Taxable income</dt>
                  <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {formatMoney(
                      selectedPayslip.taxableIncome ?? 0,
                      selectedPayslip.currency,
                    )}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedPayslip(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                loading={downloadingPayslipId === selectedPayslip.id}
                disabled={Boolean(downloadingPayslipId)}
                onClick={() => void handleDownload(selectedPayslip.id)}
              >
                Download PDF
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
