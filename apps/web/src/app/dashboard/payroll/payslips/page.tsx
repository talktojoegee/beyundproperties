'use client';

import { usePayrollPayslips } from '@saas/hooks';
import { Card, CardBody, Pagination } from '@saas/ui';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';

const PAGE_SIZE = 20;

export default function PayrollPayslipsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = usePayrollPayslips(
    { page, limit: PAGE_SIZE },
    true,
  );

  return (
    <PayrollAddonGate
      title="Payslips"
      description="All generated payslips with Nigeria PAYE and statutory deductions"
    >
      <Card>
        <CardBody>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading payslips…</p>
          ) : data?.data.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                    <th className="py-2 pr-4">Employee</th>
                    <th className="py-2 pr-4">Period</th>
                    <th className="py-2 pr-4">Pay date</th>
                    <th className="py-2 pr-4">Gross</th>
                    <th className="py-2 pr-4">PAYE</th>
                    <th className="py-2 pr-4">Net</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((payslip) => (
                    <tr
                      key={payslip.id}
                      className="border-b border-slate-100 dark:border-slate-800"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-medium">{payslip.employeeName}</div>
                        <div className="text-xs text-slate-500">
                          {payslip.reference}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        {payslip.periodStart} – {payslip.periodEnd}
                      </td>
                      <td className="py-3 pr-4">{payslip.payDate}</td>
                      <td className="py-3 pr-4">
                        ₦{payslip.grossAmount.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4">
                        ₦{(payslip.payeAmount ?? 0).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4">
                        ₦{payslip.netAmount.toLocaleString()}
                      </td>
                      <td className="py-3 capitalize">{payslip.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No payslips yet. Process a pay run to generate payslips.
            </p>
          )}
          <Pagination
            page={data?.meta.page ?? page}
            totalPages={data?.meta.totalPages ?? 1}
            total={data?.meta.total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </CardBody>
      </Card>
    </PayrollAddonGate>
  );
}
