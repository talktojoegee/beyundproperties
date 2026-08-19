'use client';

import type {
  ProjectCountStatDto,
  ProjectMonthlyTrendDto,
} from '@saas/types';
import {
  Area,
  AreaChart,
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
import {
  getProjectPriorityChartColor,
  getProjectStatusChartColor,
  getProjectTaskStatusChartColor,
} from '../../lib/project-utils';

type ChartTooltipProps = {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
};

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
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
          key={item.dataKey ?? item.name}
          className="tabular-nums text-slate-700 dark:text-slate-200"
        >
          <span
            className="mr-2 inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          {item.name}: {item.value}
        </p>
      ))}
    </div>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/30 dark:border-slate-700 dark:bg-white/5">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

export function ProjectStatusDonutChart({
  items,
}: {
  items: ProjectCountStatDto[];
}) {
  const data = items.map((item) => ({
    name: item.label,
    value: item.count,
    fill: getProjectStatusChartColor(item.key),
  }));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return <ChartEmpty message="No projects in this range" />;
  }

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={68}
            outerRadius={96}
            paddingAngle={3}
            stroke="transparent"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            formatter={(value) => (
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {value}
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-8">
        <div className="text-center">
          <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {total}
          </p>
          <p className="text-xs text-slate-500">Projects</p>
        </div>
      </div>
    </div>
  );
}

export function ProjectTaskStatusBarChart({
  items,
}: {
  items: ProjectCountStatDto[];
}) {
  const data = items.map((item) => ({
    name: item.label,
    count: item.count,
    fill: getProjectTaskStatusChartColor(item.key),
  }));

  if (data.length === 0) {
    return <ChartEmpty message="No tasks in this range" />;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="rgba(148,163,184,0.2)"
        />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
          interval={0}
          angle={data.length > 4 ? -18 : 0}
          textAnchor={data.length > 4 ? 'end' : 'middle'}
          height={data.length > 4 ? 52 : 32}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={<ChartTooltip />}
          cursor={{ fill: 'rgba(59,130,246,0.06)' }}
        />
        <Bar dataKey="count" name="Tasks" radius={[8, 8, 0, 0]} maxBarSize={52}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProjectPriorityPieChart({
  items,
}: {
  items: ProjectCountStatDto[];
}) {
  const data = items.map((item) => ({
    name: item.label,
    value: item.count,
    fill: getProjectPriorityChartColor(item.key),
  }));

  if (data.length === 0) {
    return <ChartEmpty message="No priority data yet" />;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={92}
          paddingAngle={2}
          stroke="transparent"
          label={({ name, percent }) =>
            percent != null && percent >= 0.08
              ? `${name} ${(percent * 100).toFixed(0)}%`
              : ''
          }
          labelLine={false}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
        <Legend
          verticalAlign="bottom"
          iconType="circle"
          formatter={(value) => (
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {value}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ProjectTaskTrendAreaChart({
  trend,
}: {
  trend: ProjectMonthlyTrendDto[];
}) {
  const hasData = trend.some(
    (item) => item.completed > 0 || item.created > 0,
  );

  if (!hasData) {
    return <ChartEmpty message="No task activity in this range" />;
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart
        data={trend}
        margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
      >
        <defs>
          <linearGradient id="projectCompletedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#34d399" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#34d399" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="projectCreatedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="rgba(148,163,184,0.2)"
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip content={<ChartTooltip />} />
        <Legend
          verticalAlign="top"
          iconType="circle"
          formatter={(value) => (
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {value}
            </span>
          )}
        />
        <Area
          type="monotone"
          dataKey="created"
          name="Created"
          stroke="#38bdf8"
          fill="url(#projectCreatedFill)"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="completed"
          name="Completed"
          stroke="#34d399"
          fill="url(#projectCompletedFill)"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
