'use client';

import { useDeleteSalaryStructure, useSalaryStructures } from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CurrencyDisplay,
  EmptyRow,
  Input,
  Pagination,
  Table,
  Td,
  Th,
} from '@saas/ui';
import { formatDisplayDate } from '@saas/ui';
import Link from 'next/link';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PayrollAddonGate } from '../../../../components/payroll/payroll-addon-gate';

const PAGE_SIZE = 20;

export default function SalaryStructuresPage() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useSalaryStructures(
    { page, limit: PAGE_SIZE, search: query || undefined },
    true,
  );
  const deleteStructure = useDeleteSalaryStructure();

  return (
    <PayrollAddonGate
      title="Salary Structures"
      description="Employee compensation packages with allowances and deductions"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(search.trim());
            setPage(1);
          }}
        >
          <Input
            placeholder="Search employee…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
        <Link href="/dashboard/payroll/salary-structures/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New Structure
          </Button>
        </Link>
      </div>

      <Card>
        <CardBody>
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th>Department</Th>
                <Th>Basic Salary</Th>
                <Th>Gross Salary</Th>
                <Th>Effective Date</Th>
                <Th>Components</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={8}>Loading salary structures…</EmptyRow>
              ) : data?.data.length ? (
                data.data.map((structure) => (
                  <tr key={structure.id}>
                    <Td>
                      <div className="font-semibold">
                        {structure.employeeName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {structure.employeeNumber ?? '—'}
                      </div>
                    </Td>
                    <Td>{structure.departmentName ?? '—'}</Td>
                    <Td>
                      <CurrencyDisplay
                        amount={structure.basicSalary}
                        currency="NGN"
                      />
                    </Td>
                    <Td className="text-emerald-600">
                      <CurrencyDisplay
                        amount={structure.grossSalary}
                        currency="NGN"
                      />
                    </Td>
                    <Td>{formatDisplayDate(structure.effectiveDate)}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {structure.allowanceCount > 0 ? (
                          <Badge tone="violet">
                            {structure.allowanceCount} allow.
                          </Badge>
                        ) : null}
                        {structure.deductionCount > 0 ? (
                          <Badge tone="amber">
                            {structure.deductionCount} ded.
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td>
                      <Badge tone="green">Active</Badge>
                    </Td>
                    <Td>
                      <div className="flex gap-2">
                        <Link
                          href={`/dashboard/payroll/salary-structures/${structure.id}/edit`}
                          className="inline-flex items-center rounded-xl border border-white/60 px-3 py-1.5 text-sm dark:border-white/10"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void deleteStructure.mutateAsync(structure.id)
                          }
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              ) : (
                <EmptyRow colSpan={8}>No salary structures yet.</EmptyRow>
              )}
            </tbody>
          </Table>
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
