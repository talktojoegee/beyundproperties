'use client';

import type {
  PropertyEstateCountStatDto,
  PropertyEstateMonthlyTrendDto,
} from '@saas/types';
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

const STATUS_COLORS = [
  '#2563eb',
  '#16a34a',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#64748b',
];

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/60 dark:border-white/10 dark:bg-slate-900/40">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

function CurrencyTooltip({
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
    <div className="rounded-xl border border-white/60 bg-white/90 px-3 py-2 text-sm shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-slate-900/90">
      {label ? (
        <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
      ) : null}
      {payload.map((item) => (
        <p
          key={item.name}
          className="tabular-nums text-slate-700 dark:text-slate-200"
        >
          <span
            className="mr-2 inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          {item.name}:{' '}
          {Number(item.value ?? 0).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </p>
      ))}
    </div>
  );
}

export function PropertyEstateStatusDonutChart({
  title,
  items,
  emptyMessage,
}: {
  title: string;
  items: PropertyEstateCountStatDto[];
  emptyMessage: string;
}) {
  const data = items.map((item, index) => ({
    name: item.label,
    value: item.count,
    fill: STATUS_COLORS[index % STATUS_COLORS.length],
  }));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      {total === 0 ? (
        <ChartEmpty message={emptyMessage} />
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={88}
              paddingAngle={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function PropertyEstateRevenueTrendChart({
  items,
  showInvoiced = true,
}: {
  items: PropertyEstateMonthlyTrendDto[];
  showInvoiced?: boolean;
}) {
  const data = items.map((item) => ({
    label: item.label,
    invoiced: Number(item.invoiced),
    paid: Number(item.paid),
    revenue: Number(item.revenue),
  }));

  const hasValues = data.some(
    (item) => item.invoiced > 0 || item.paid > 0 || item.revenue > 0,
  );

  if (!hasValues) {
    return <ChartEmpty message="No revenue activity in the last 6 months" />;
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200/70" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend />
        {showInvoiced ? (
          <Bar
            dataKey="invoiced"
            name="Invoiced"
            fill="#93c5fd"
            radius={[6, 6, 0, 0]}
          />
        ) : null}
        <Bar
          dataKey={showInvoiced ? 'paid' : 'revenue'}
          name={showInvoiced ? 'Collected' : 'Posted revenue'}
          fill="#2563eb"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function PropertyEstateAccountingTrendChart({
  items,
}: {
  items: Array<{ label: string; revenue: string }>;
}) {
  const data = items.map((item) => ({
    label: item.label,
    revenue: Number(item.revenue),
  }));

  if (!data.some((item) => item.revenue > 0)) {
    return (
      <ChartEmpty message="No posted ledger revenue in the last 6 months" />
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200/70" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip content={<CurrencyTooltip />} />
        <Legend />
        <Line
          type="monotone"
          dataKey="revenue"
          name="Posted revenue"
          stroke="#16a34a"
          strokeWidth={2}
          dot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function PropertyEstateOccupancyChart({
  occupied,
  vacant,
  maintenance,
}: {
  occupied: number;
  vacant: number;
  maintenance: number;
}) {
  const data = [
    { name: 'Occupied', value: occupied, fill: '#16a34a' },
    { name: 'Vacant', value: vacant, fill: '#f59e0b' },
    { name: 'Maintenance', value: maintenance, fill: '#ef4444' },
  ].filter((item) => item.value > 0);

  if (data.length === 0) {
    return <ChartEmpty message="No units in this estate yet" />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200/70" />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fontSize: 12 }}
          width={90}
        />
        <Tooltip />
        <Bar dataKey="value" name="Units" radius={[0, 6, 6, 0]}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
