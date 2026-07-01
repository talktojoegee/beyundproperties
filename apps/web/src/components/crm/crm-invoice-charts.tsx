'use client';

import type {
  CrmInvoiceRevenueTrendDto,
  CrmInvoiceStatusBreakdownDto,
} from '@saas/types';
import { formatCurrency } from '@saas/ui';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const STATUS_COLORS: Record<string, string> = {
  draft: '#94a3b8',
  sent: '#0ea5e9',
  paid: '#10b981',
  overdue: '#f59e0b',
  cancelled: '#f43f5e',
};

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/30 dark:border-slate-700 dark:bg-white/5">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

export function CrmInvoiceStatusDonutChart({
  items,
}: {
  items: CrmInvoiceStatusBreakdownDto[];
}) {
  const data = items
    .filter((item) => item.count > 0)
    .map((item) => ({
      name: item.status.replace('_', ' '),
      value: item.count,
      amount: Number.parseFloat(item.amount) || 0,
      fill: STATUS_COLORS[item.status] ?? '#64748b',
    }));

  if (data.length === 0) {
    return <ChartEmpty message="No invoices in this period" />;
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
            `${value} invoice${value === 1 ? '' : 's'}`,
            item.payload.name,
          ]}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function CrmInvoiceStatusBarChart({
  items,
}: {
  items: CrmInvoiceStatusBreakdownDto[];
}) {
  const data = items.map((item) => ({
    name: item.status.replace('_', ' '),
    amount: Number.parseFloat(item.amount) || 0,
    fill: STATUS_COLORS[item.status] ?? '#64748b',
  }));

  if (data.every((item) => item.amount === 0)) {
    return <ChartEmpty message="No invoice value in this period" />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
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
          tickFormatter={(value) => formatCurrency(value)}
        />
        <Tooltip formatter={(value: number) => formatCurrency(value)} />
        <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CrmInvoiceRevenueTrendChart({
  items,
}: {
  items: CrmInvoiceRevenueTrendDto[];
}) {
  const data = items.map((item) => ({
    name: item.label,
    invoiced: Number.parseFloat(item.invoiced) || 0,
    collected: Number.parseFloat(item.collected) || 0,
  }));

  if (data.every((item) => item.invoiced === 0 && item.collected === 0)) {
    return <ChartEmpty message="No revenue trend data yet" />;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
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
          tickFormatter={(value) => formatCurrency(value)}
        />
        <Tooltip formatter={(value: number) => formatCurrency(value)} />
        <Legend />
        <Line
          type="monotone"
          dataKey="invoiced"
          name="Invoiced"
          stroke="#6366f1"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          type="monotone"
          dataKey="collected"
          name="Collected"
          stroke="#10b981"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
