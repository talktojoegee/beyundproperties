'use client';

import { getLogisticsStatusLabel } from '@saas/constants';
import { LogisticsOverviewDto } from '@saas/types';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PIPELINE_COLORS = [
  '#0ea5e9',
  '#8b5cf6',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#64748b',
  '#ec4899',
  '#14b8a6',
];

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value);

export function LogisticsOverviewCharts({
  data,
}: {
  data: LogisticsOverviewDto;
}) {
  const statusData = Object.entries(data.byStatus)
    .map(([status, count]) => ({
      name: getLogisticsStatusLabel(status),
      status,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const pipelineData = [
    { name: 'Pickup', count: data.pendingPickup },
    { name: 'Transit', count: data.inTransit },
    { name: 'OFD', count: data.outForDelivery },
    { name: 'Delivered', count: data.delivered },
    { name: 'Failed', count: data.failed },
    { name: 'Returned', count: data.returned },
  ];

  const moneyData = [
    { name: 'Delivery fees', amount: data.deliveryFeeRevenue },
    { name: 'Insurance', amount: data.insuranceFeeRevenue },
    { name: 'COD pending', amount: data.codPendingAmount },
    { name: 'COD held', amount: data.codOutstandingHeld },
    {
      name: 'Commissions due',
      amount: data.commissionPendingAmount + data.commissionApprovedAmount,
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:col-span-1">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Status mix
        </h3>
        <div className="mt-2 h-[220px]">
          {statusData.length === 0 ? (
            <p className="flex h-full items-center justify-center text-sm text-slate-500">
              No shipment data yet
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {statusData.map((entry, index) => (
                    <Cell
                      key={entry.status}
                      fill={PIPELINE_COLORS[index % PIPELINE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:col-span-1">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Pipeline volume
        </h3>
        <div className="mt-2 h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pipelineData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#e11d48" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:col-span-1">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Money movement
        </h3>
        <div className="mt-2 h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={moneyData} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="name"
                width={100}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={(value: number) => money(value)} />
              <Bar dataKey="amount" fill="#0f766e" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
