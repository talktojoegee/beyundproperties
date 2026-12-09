'use client';

import { formatAgentMoney } from './agents-shared';
import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function useChartReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);
  return ready;
}

export function AgentsPaidSparkline({
  data,
}: {
  data: Array<{ name: string; amount: number }>;
}) {
  const ready = useChartReady();
  if (!ready) {
    return <div className="mt-6 h-28 animate-pulse rounded-2xl bg-white/10" />;
  }
  return (
    <div className="mt-6 h-28 w-full min-w-0 [&_.recharts-cartesian-axis-tick-value]:fill-white/70 [&_.recharts-cartesian-axis-tick-value]:text-[10px]">
      <ResponsiveContainer
        width="100%"
        height="100%"
        debounce={80}
        minWidth={0}
      >
        <BarChart data={data} barCategoryGap="12%">
          <XAxis dataKey="name" axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.08)' }}
            contentStyle={{
              borderRadius: 12,
              border: 'none',
              background: 'rgba(15,23,42,0.92)',
              color: '#f8fafc',
              fontSize: 12,
            }}
            formatter={(value) => [
              formatAgentMoney(String(value ?? 0)),
              'Paid',
            ]}
          />
          <Bar
            dataKey="amount"
            fill="rgba(255,255,255,0.45)"
            radius={[6, 6, 2, 2]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AgentsCommissionBarChart({
  data,
}: {
  data: Array<{ name: string; earned: number; paid: number }>;
}) {
  const ready = useChartReady();
  if (!ready) {
    return (
      <div className="mt-4 h-56 animate-pulse rounded-2xl bg-stone-100 dark:bg-stone-800/50" />
    );
  }
  return (
    <div className="mt-4 h-56 w-full min-w-0">
      <ResponsiveContainer
        width="100%"
        height="100%"
        debounce={80}
        minWidth={0}
      >
        <BarChart data={data} barGap={2} barCategoryGap="8%">
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(148,163,184,0.25)"
          />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            fontSize={10}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            fontSize={11}
            width={48}
            tickFormatter={(v) =>
              v >= 1_000_000
                ? `${(v / 1_000_000).toFixed(1)}m`
                : v >= 1_000
                  ? `${(v / 1_000).toFixed(0)}k`
                  : String(v)
            }
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              formatAgentMoney(String(value)),
              name === 'earned' ? 'Earned' : 'Paid',
            ]}
          />
          <Legend />
          <Bar
            dataKey="earned"
            name="Earned"
            fill="#c00000"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="paid"
            name="Paid"
            fill="#f99d1c"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
