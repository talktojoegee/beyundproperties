'use client';

import type {
  HrDepartmentHeadcountDto,
  HrEmployeeStatusCountDto,
  HrLeaveByDepartmentDto,
} from '@saas/types';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_COLORS: Record<string, string> = {
  active: '#10b981',
  inactive: '#94a3b8',
  terminated: '#f43f5e',
  on_leave: '#0ea5e9',
};

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/30 dark:border-slate-700 dark:bg-white/5">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

export function HrEmployeeStatusDonutChart({
  items,
}: {
  items: HrEmployeeStatusCountDto[];
}) {
  const data = items
    .filter((item) => item.count > 0)
    .map((item) => ({
      name: item.status.replace('_', ' '),
      value: item.count,
      fill: STATUS_COLORS[item.status] ?? '#64748b',
    }));

  if (data.length === 0) {
    return <ChartEmpty message="No employees yet" />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={58}
          outerRadius={88}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, _name, item) => [
            `${value} employee${value === 1 ? '' : 's'}`,
            item.payload.name,
          ]}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function HrLeaveByDepartmentBarChart({
  items,
}: {
  items: HrLeaveByDepartmentDto[];
}) {
  const data = items.map((item) => ({
    name: item.departmentName,
    onLeave: item.onLeaveCount,
    active: item.activeCount,
  }));

  if (data.every((item) => item.onLeave === 0 && item.active === 0)) {
    return <ChartEmpty message="No leave or active employees by department" />;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#e2e8f0"
        />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip />
        <Legend />
        <Bar
          dataKey="onLeave"
          name="On leave"
          fill="#0ea5e9"
          radius={[6, 6, 0, 0]}
        />
        <Bar
          dataKey="active"
          name="Active"
          fill="#10b981"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HrHeadcountByDepartmentBarChart({
  items,
}: {
  items: HrDepartmentHeadcountDto[];
}) {
  const data = items.map((item) => ({
    name: item.departmentName,
    employees: item.employeeCount,
    fill: '#6366f1',
  }));

  if (data.every((item) => item.employees === 0)) {
    return <ChartEmpty message="No employees assigned to departments" />;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#e2e8f0"
        />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip
          formatter={(value: number) => [
            `${value} employee${value === 1 ? '' : 's'}`,
            'Headcount',
          ]}
        />
        <Bar dataKey="employees" radius={[8, 8, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
