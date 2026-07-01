'use client';

import { HR_EMPLOYEE_STATUSES } from '@saas/constants';
import {
  useHrDepartmentsAll,
  useHrEmployeeStatusCounts,
  useHrEmployees,
} from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  ColorStatCard,
  EmptyRow,
  Input,
  Pagination,
  SearchableSelect,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
} from '@saas/ui';
import {
  Eye,
  Pencil,
  Plus,
  UserCheck,
  UserMinus,
  UserX,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import { HrAddonGate } from '../../../../components/hr/hr-addon-gate';

const STATUS_CARD_COLORS: Record<
  string,
  'emerald' | 'blue' | 'rose' | 'amber' | 'indigo'
> = {
  active: 'emerald',
  inactive: 'amber',
  terminated: 'rose',
  on_leave: 'blue',
};

const STATUS_ICONS: Record<string, ReactNode> = {
  active: <UserCheck className="h-5 w-5" />,
  inactive: <UserMinus className="h-5 w-5" />,
  terminated: <UserX className="h-5 w-5" />,
  on_leave: <Users className="h-5 w-5" />,
};

function formatEmployeeName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

export default function HrEmployeesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading } = useHrEmployees({
    page,
    limit,
    search: search || undefined,
    status: status || undefined,
    departmentId: departmentId || undefined,
  });
  const { data: departments } = useHrDepartmentsAll();
  const { data: statusCounts, isLoading: statusCountsLoading } =
    useHrEmployeeStatusCounts();

  const statusCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of statusCounts ?? []) {
      map.set(item.status, item.count);
    }
    return map;
  }, [statusCounts]);

  const totalEmployees = useMemo(
    () => (statusCounts ?? []).reduce((sum, item) => sum + item.count, 0),
    [statusCounts],
  );

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...HR_EMPLOYEE_STATUSES.map((item) => ({
        value: item.value,
        label: item.label,
      })),
    ],
    [],
  );

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'All departments' },
      ...(departments?.map((dept) => ({
        value: dept.id,
        label: dept.name,
      })) ?? []),
    ],
    [departments],
  );

  return (
    <HrAddonGate
      title="Employees"
      description="Manage your workforce directory"
      action={
        <Link href="/dashboard/hr/employees/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add employee
          </Button>
        </Link>
      }
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <ColorStatCard
          label="Total employees"
          value={statusCountsLoading ? '—' : String(totalEmployees)}
          hint="All records"
          color="indigo"
          icon={<Users className="h-5 w-5" />}
        />
        {HR_EMPLOYEE_STATUSES.map((item) => (
          <ColorStatCard
            key={item.value}
            label={item.label}
            value={
              statusCountsLoading
                ? '—'
                : String(statusCountMap.get(item.value) ?? 0)
            }
            hint={`${item.label} employees`}
            color={STATUS_CARD_COLORS[item.value] ?? 'indigo'}
            icon={STATUS_ICONS[item.value] ?? <Users className="h-5 w-5" />}
          />
        ))}
      </div>

      <Card className="mb-6">
        <CardBody>
          <form
            className="grid gap-3 md:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
          >
            <div className="md:col-span-2">
              <Input
                placeholder="Search employees…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
            <SearchableSelect
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              options={statusOptions}
            />
            <SearchableSelect
              value={departmentId}
              onChange={(value) => {
                setDepartmentId(value);
                setPage(1);
              }}
              options={departmentOptions}
            />
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Name</Th>
                <Th>Employee #</Th>
                <Th>Department</Th>
                <Th>Job title</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading employees…" />
              ) : (data?.data.length ?? 0) === 0 ? (
                <EmptyRow colSpan={7} message="No employees found" />
              ) : (
                data?.data.map((employee, index) => (
                  <tr key={employee.id}>
                    <SerialTd index={index} page={page} pageSize={limit} />
                    <Td>
                      <Link
                        href={`/dashboard/hr/employees/${employee.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {formatEmployeeName(
                          employee.firstName,
                          employee.lastName,
                        )}
                      </Link>
                      {employee.email ? (
                        <p className="text-xs text-slate-500">
                          {employee.email}
                        </p>
                      ) : null}
                      {employee.isWorkspaceOwner ? (
                        <Badge tone="brand" className="mt-1">
                          Super admin
                        </Badge>
                      ) : null}
                    </Td>
                    <Td>{employee.employeeNumber ?? '—'}</Td>
                    <Td>{employee.departmentName ?? '—'}</Td>
                    <Td>{employee.jobTitle ?? '—'}</Td>
                    <Td>
                      <Badge tone="gray" className="capitalize">
                        {employee.status.replace('_', ' ')}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex gap-1">
                        <Link href={`/dashboard/hr/employees/${employee.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Link
                          href={`/dashboard/hr/employees/${employee.id}/edit`}
                        >
                          <Button variant="ghost" size="sm">
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>

      {data?.meta ? (
        <div className="mt-4">
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </HrAddonGate>
  );
}
