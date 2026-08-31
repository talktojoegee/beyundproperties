'use client';

import {
  downloadHrAttendanceExport,
  useHrAttendanceEntries,
  useHrAttendanceOverview,
  useHrDepartmentsAll,
  useHrEmployees,
} from '@saas/hooks';
import {
  Button,
  ColorStatCard,
  Input,
  Label,
  SearchableSelect,
} from '@saas/ui';
import {
  Clock,
  FileSpreadsheet,
  FileText,
  Timer,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HrAttendanceChartsSection } from './hr-attendance-charts';
import {
  HrAttendanceStatusFilter,
  HrAttendanceTable,
} from './hr-attendance-table';

function formatAverageMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours > 0) return `${hours}h ${remainder}m`;
  return `${remainder}m`;
}

export function HrAttendanceOverviewTab() {
  const [status, setStatus] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null);

  const exportFilters = useMemo(
    () => ({
      status: status || undefined,
      employeeId: employeeId || undefined,
      departmentId: departmentId || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      search: search || undefined,
    }),
    [status, employeeId, departmentId, dateFrom, dateTo, search],
  );

  async function handleExport(format: 'pdf' | 'xlsx') {
    setExporting(format);
    try {
      await downloadHrAttendanceExport({ format, ...exportFilters });
    } finally {
      setExporting(null);
    }
  }

  const { data: overview, isLoading: overviewLoading } =
    useHrAttendanceOverview(true);
  const { data: entriesPage, isLoading: entriesLoading } =
    useHrAttendanceEntries(
      {
        page,
        limit,
        status: status || undefined,
        employeeId: employeeId || undefined,
        departmentId: departmentId || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        search: search || undefined,
      },
      true,
    );
  const { data: employees } = useHrEmployees(
    { page: 1, limit: 100, status: 'active' },
    true,
  );
  const { data: departments } = useHrDepartmentsAll(true);

  const employeeOptions = useMemo(
    () => [
      { value: '', label: 'All employees' },
      ...(employees?.data ?? []).map((employee) => ({
        value: employee.id,
        label: `${employee.firstName} ${employee.lastName}`.trim(),
      })),
    ],
    [employees?.data],
  );

  const departmentOptions = useMemo(
    () => [
      { value: '', label: 'All departments' },
      ...(departments ?? []).map((department) => ({
        value: department.id,
        label: department.name,
      })),
    ],
    [departments],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ColorStatCard
          label="Clocked in now"
          value={overviewLoading ? '—' : String(overview?.clockedInNow ?? 0)}
          hint="Active sessions"
          color="brand"
          icon={<UserCheck className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Sessions today"
          value={overviewLoading ? '—' : String(overview?.sessionsToday ?? 0)}
          hint={`${overview?.closedSessionsToday ?? 0} completed`}
          color="blue"
          icon={<Clock className="h-5 w-5" />}
        />
        <ColorStatCard
          label="Avg time today"
          value={
            overviewLoading
              ? '—'
              : formatAverageMinutes(overview?.averageWorkedMinutesToday ?? 0)
          }
          hint={`Target ${formatAverageMinutes(overview?.standardWorkMinutes ?? 0)}`}
          color="emerald"
          icon={<Timer className="h-5 w-5" />}
        />
        <ColorStatCard
          label="7-day sessions"
          value={
            overviewLoading
              ? '—'
              : String(
                  overview?.dailyTrend.reduce(
                    (total, item) => total + item.sessions,
                    0,
                  ) ?? 0,
                )
          }
          hint="Last week total"
          color="amber"
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      <HrAttendanceChartsSection dailyTrend={overview?.dailyTrend ?? []} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <HrAttendanceStatusFilter
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        <SearchableSelect
          value={employeeId}
          onChange={(value) => {
            setEmployeeId(value);
            setPage(1);
          }}
          options={employeeOptions}
          name="employee"
          label="Employee"
          placeholder="Filter by employee"
        />
        <SearchableSelect
          value={departmentId}
          onChange={(value) => {
            setDepartmentId(value);
            setPage(1);
          }}
          options={departmentOptions}
          name="department"
          label="Department"
          placeholder="Filter by department"
        />
        <div>
          <Label htmlFor="attendanceDateFrom">From date</Label>
          <Input
            id="attendanceDateFrom"
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              setPage(1);
            }}
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="attendanceDateTo">To date</Label>
          <Input
            id="attendanceDateTo"
            type="date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              setPage(1);
            }}
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="attendanceSearch">Search</Label>
          <Input
            id="attendanceSearch"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Name or employee number"
            className="mt-1"
          />
        </div>
      </div>

      <HrAttendanceTable
        entries={entriesPage?.data ?? []}
        page={page}
        pageSize={limit}
        total={entriesPage?.meta.total ?? 0}
        totalPages={entriesPage?.meta.totalPages ?? 1}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
        isLoading={entriesLoading}
        headerAction={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={exporting === 'xlsx'}
              disabled={Boolean(exporting)}
              onClick={() => void handleExport('xlsx')}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={exporting === 'pdf'}
              disabled={Boolean(exporting)}
              onClick={() => void handleExport('pdf')}
            >
              <FileText className="h-4 w-4" />
              Export PDF
            </Button>
          </div>
        }
      />
    </div>
  );
}
