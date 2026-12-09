'use client';

import type {
  CrmPipelineStageStatDto,
  CrmLeadSourceStatDto,
} from '@saas/types';
import { formatCurrency } from '@saas/ui';
import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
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
  CRM_SOURCE_CHART_COLORS,
  getCrmStageChartColor,
  getLeadSourceLabel,
} from '../../lib/crm-utils';

type ChartTooltipProps = {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    payload?: { fill?: string };
  }>;
};

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0];

  return (
    <div className="rounded-2xl border border-white/70 bg-white/85 px-3.5 py-2.5 text-sm shadow-[0_12px_32px_-12px_rgba(192,0,0,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-stone-900/92">
      <p className="font-medium text-slate-800 dark:text-slate-100">
        {item.name}
      </p>
      <p className="tabular-nums text-slate-600 dark:text-slate-300">
        {item.value}
      </p>
    </div>
  );
}

function ValueChartTooltip({
  active,
  payload,
}: ChartTooltipProps & {
  payload?: Array<{
    name?: string;
    value?: number;
    payload?: { valueAmount?: number };
  }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const item = payload[0];
  const amount = item.payload?.valueAmount;

  return (
    <div className="rounded-2xl border border-white/70 bg-white/85 px-3.5 py-2.5 text-sm shadow-[0_12px_32px_-12px_rgba(192,0,0,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-stone-900/92">
      <p className="font-medium text-slate-800 dark:text-slate-100">
        {item.name}
      </p>
      <p className="tabular-nums text-slate-600 dark:text-slate-300">
        {item.value} lead{item.value === 1 ? '' : 's'}
      </p>
      {amount != null ? (
        <p className="tabular-nums text-xs text-slate-500">
          {formatCurrency(amount)}
        </p>
      ) : null}
    </div>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[10rem] items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-white/30 dark:border-slate-700 dark:bg-white/5">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

const CRM_FINLEY_BAR_GRADIENT_ID = 'crmFinleyBarGradient';

function useChartHeight(compact = 168, comfortable = 212) {
  const [height, setHeight] = useState(comfortable);

  useEffect(() => {
    const update = () => {
      setHeight(window.innerWidth < 640 ? compact : comfortable);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, [compact, comfortable]);

  return height;
}

export function CrmFinleyPipelineChart({
  stages,
}: {
  stages: CrmPipelineStageStatDto[];
}) {
  const data = useMemo(
    () =>
      stages
        .filter((stage) => stage.count > 0)
        .map((stage) => ({
          name:
            stage.label.length > 10
              ? `${stage.label.slice(0, 9)}…`
              : stage.label,
          fullName: stage.label,
          count: stage.count,
          valueAmount: Number.parseFloat(stage.value) || 0,
        })),
    [stages],
  );

  const maxCount = useMemo(
    () => Math.max(0, ...data.map((d) => d.count)),
    [data],
  );

  const chartHeight = useChartHeight(
    data.length <= 2 ? 148 : 168,
    data.length <= 2 ? 188 : 212,
  );

  if (data.length === 0 || maxCount === 0) {
    return <ChartEmpty message="No open leads in pipeline yet" />;
  }

  const stageCount = data.length;

  return (
    <ResponsiveContainer width="100%" height={chartHeight} minWidth={0}>
      <BarChart
        data={data}
        margin={{
          top: 8,
          right: 4,
          left: stageCount > 3 ? -8 : -20,
          bottom: 0,
        }}
      >
        <defs>
          <linearGradient
            id={CRM_FINLEY_BAR_GRADIENT_ID}
            x1="0"
            y1="1"
            x2="0"
            y2="0"
          >
            <stop offset="0%" stopColor="#9a0000" />
            <stop offset="55%" stopColor="#c00000" />
            <stop offset="100%" stopColor="#f87171" />
          </linearGradient>
        </defs>
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#9ca3af' }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={<ValueChartTooltip />}
          cursor={{ fill: 'rgba(192,0,0,0.04)', radius: 8 }}
        />
        <Bar
          dataKey="count"
          radius={[10, 10, 4, 4]}
          maxBarSize={stageCount <= 2 ? 72 : 48}
          barCategoryGap={stageCount <= 3 ? '28%' : '18%'}
        >
          {data.map((entry) => (
            <Cell
              key={entry.fullName}
              fill={
                entry.count === maxCount
                  ? `url(#${CRM_FINLEY_BAR_GRADIENT_ID})`
                  : '#e5e7eb'
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CrmPipelineBarChart({
  stages,
}: {
  stages: CrmPipelineStageStatDto[];
}) {
  const data = stages
    .filter((stage) => stage.count > 0)
    .map((stage) => ({
      name: stage.label,
      count: stage.count,
      valueAmount: Number.parseFloat(stage.value) || 0,
      fill: getCrmStageChartColor(stage.color),
    }));

  if (data.length === 0) {
    return <ChartEmpty message="No pipeline data yet" />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
          interval={0}
          angle={data.length > 4 ? -24 : 0}
          textAnchor={data.length > 4 ? 'end' : 'middle'}
          height={data.length > 4 ? 56 : 32}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          content={<ValueChartTooltip />}
          cursor={{ fill: 'rgba(192,0,0,0.06)' }}
        />
        <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={48}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CrmDealOutcomeDonutChart({
  openLeads,
  wonLeads,
  lostLeads,
}: {
  openLeads: number;
  wonLeads: number;
  lostLeads: number;
}) {
  const chartHeight = useChartHeight();
  const data = [
    { name: 'Open', value: openLeads, fill: '#38bdf8' },
    { name: 'Won', value: wonLeads, fill: '#34d399' },
    { name: 'Lost', value: lostLeads, fill: '#f87171' },
  ].filter((item) => item.value > 0);

  const total = openLeads + wonLeads + lostLeads;

  if (total === 0) {
    return <ChartEmpty message="No deals yet" />;
  }

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={chartHeight} minWidth={0}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={chartHeight < 240 ? 48 : 62}
            outerRadius={chartHeight < 240 ? 70 : 88}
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
          <p className="text-xs text-slate-500">Total leads</p>
        </div>
      </div>
    </div>
  );
}

export function CrmLeadSourcePieChart({
  sources,
}: {
  sources: CrmLeadSourceStatDto[];
}) {
  const chartHeight = useChartHeight();
  const data = sources
    .filter((item) => item.count > 0)
    .map((item, index) => ({
      name: getLeadSourceLabel(item.source),
      value: item.count,
      fill: CRM_SOURCE_CHART_COLORS[index % CRM_SOURCE_CHART_COLORS.length],
    }));

  if (data.length === 0) {
    return <ChartEmpty message="No source data yet" />;
  }

  return (
    <ResponsiveContainer width="100%" height={chartHeight} minWidth={0}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={chartHeight < 240 ? 70 : 88}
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
