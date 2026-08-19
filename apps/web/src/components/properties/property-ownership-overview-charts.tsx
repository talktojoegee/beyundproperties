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

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  approved: '#16a34a',
  rejected: '#ef4444',
  cancelled: '#94a3b8',
};

const TYPE_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#f97316'];

const DEFAULT_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'];
const DEFAULT_TYPES = ['allocation', 'deallocation', 'update', 'transfer'];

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
    <div className="rounded-xl border border-white/60 bg-white/95 px-3 py-2 text-sm shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/95">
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
  accent,
}: {
  message: string;
  icon: typeof PieChartIcon;
  accent: string;
}) {
  return (
    <div className="flex h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-gradient-to-br from-white/80 to-slate-50/80 dark:border-slate-700 dark:from-slate-900/40 dark:to-slate-950/40">
      <div
        className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl shadow-inner"
        style={{ backgroundColor: `${accent}18`, color: accent }}
      >
        <Icon className="h-7 w-7" />
      </div>
      <p className="max-w-[220px] text-center text-sm text-slate-500">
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
          className="flex items-center gap-2 rounded-xl bg-slate-50/80 px-2.5 py-2 dark:bg-slate-800/50"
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

export function OwnershipRequestsStatusDonutChart({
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
          message="No requests yet. Submit an allocation to see status breakdown."
          icon={PieChartIcon}
          accent="#f59e0b"
        />
      )}
      <StatusLegend items={items} />
    </div>
  );
}

export function OwnershipRequestsTypeBarChart({
  items,
}: {
  items: Array<{ type: string; count: number }>;
}) {
  const data = DEFAULT_TYPES.map((type, index) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1),
    count: items.find((item) => item.type === type)?.count ?? 0,
    fill: TYPE_COLORS[index % TYPE_COLORS.length],
  }));

  const hasData = data.some((item) => item.count > 0);

  if (!hasData) {
    return (
      <ChartEmpty
        message="Request types will appear once allocations and deallocations are submitted."
        icon={BarChart3}
        accent="#8b5cf6"
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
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
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
        <Bar dataKey="count" radius={[10, 10, 0, 0]} maxBarSize={48}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function OwnershipAuditActivityLineChart({
  items,
}: {
  items: Array<{ date: string; label: string; count: number }>;
}) {
  const hasData = items.some((item) => item.count > 0);

  if (!hasData) {
    return (
      <ChartEmpty
        message="Audit events will chart here as approvals, allocations, and removals occur."
        icon={TrendingUp}
        accent="#0ea5e9"
      />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={items} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="auditLineGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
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
          stroke="#0284c7"
          strokeWidth={3}
          dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#fff' }}
          activeDot={{ r: 6, fill: '#0ea5e9' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
