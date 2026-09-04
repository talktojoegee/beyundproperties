'use client';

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
import { BarChart3, PieChart as PieChartIcon, TrendingUp } from 'lucide-react';
import { LeaseStatusDto } from '@saas/types';
import { TenancyTrendPoint } from './tenancy-overview-utils';

const STATUS_COLORS: Record<LeaseStatusDto, string> = {
  draft: '#f59e0b',
  active: '#16a34a',
  expired: '#94a3b8',
  terminated: '#ef4444',
};

const DEFAULT_STATUSES: LeaseStatusDto[] = [
  'draft',
  'active',
  'expired',
  'terminated',
];

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label ? <p className="mb-1 text-xs text-slate-500">{label}</p> : null}
      {payload.map((item) => (
        <p
          key={item.name}
          className="font-medium text-slate-800 dark:text-slate-100"
        >
          {item.name}: {item.value}
        </p>
      ))}
    </div>
  );
}

function ChartEmpty({
  message,
  icon: Icon,
}: {
  message: string;
  icon: typeof PieChartIcon;
}) {
  return (
    <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-slate-50/50 dark:border-slate-700 dark:bg-slate-900/40">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon className="h-6 w-6" />
      </div>
      <p className="max-w-[240px] text-center text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}

function StatusLegend({
  items,
}: {
  items: Array<{ status: string; count: number }>;
}) {
  const lookup = new Map(items.map((item) => [item.status, item.count]));

  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      {DEFAULT_STATUSES.map((status) => (
        <div
          key={status}
          className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/50"
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: STATUS_COLORS[status] }}
          />
          <span className="truncate text-xs capitalize text-slate-600 dark:text-slate-300">
            {status}
          </span>
          <span className="ml-auto text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {lookup.get(status) ?? 0}
          </span>
        </div>
      ))}
    </div>
  );
}

export function TenancyLeaseStatusDonutChart({
  items,
}: {
  items: Array<{ status: string; count: number }>;
}) {
  const data = DEFAULT_STATUSES.map((status) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1),
    value: items.find((item) => item.status === status)?.count ?? 0,
    fill: STATUS_COLORS[status],
  })).filter((item) => item.value > 0);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div>
      {total > 0 ? (
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={3}
              stroke="rgba(255,255,255,0.8)"
              strokeWidth={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value) => (
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {value}
                </span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <ChartEmpty
          message="Lease status breakdown appears once agreements are created."
          icon={PieChartIcon}
        />
      )}
      <StatusLegend items={items} />
    </div>
  );
}

export function TenancyOccupancyBarChart({
  items,
}: {
  items: Array<{ name: string; count: number; fill: string }>;
}) {
  const hasData = items.some((item) => item.count > 0);

  if (!hasData) {
    return (
      <ChartEmpty
        message="Occupancy mix appears once units and leases are recorded."
        icon={BarChart3}
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart
        data={items}
        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#e2e8f0"
        />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ fill: 'rgba(220,38,38,0.06)' }}
        />
        <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
          {items.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TenancyLeaseActivityLineChart({
  items,
}: {
  items: TenancyTrendPoint[];
}) {
  const hasData = items.some((item) => item.count > 0);

  if (!hasData) {
    return (
      <ChartEmpty
        message="Lease events will chart here as move-ins, activations, and terminations occur."
        icon={TrendingUp}
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart
        data={items}
        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#e2e8f0"
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: '#64748b' }}
          interval="preserveStartEnd"
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ChartTooltip />} />
        <Line
          type="monotone"
          dataKey="count"
          name="Events"
          stroke="#dc2626"
          strokeWidth={2.5}
          dot={{ r: 3, fill: '#dc2626', strokeWidth: 2, stroke: '#fff' }}
          activeDot={{ r: 5, fill: '#dc2626' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
