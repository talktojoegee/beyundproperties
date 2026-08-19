'use client';

import type { HrAttendanceDailyTrendDto } from '@saas/types';
import { Card, CardBody, CardHeader } from '@saas/ui';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/30 dark:border-slate-700 dark:bg-white/5">
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

function formatShortDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function HrAttendanceSessionsChart({
  items,
}: {
  items: HrAttendanceDailyTrendDto[];
}) {
  const data = items.map((item) => ({
    label: formatShortDate(item.date),
    sessions: item.sessions,
  }));

  if (!data.some((item) => item.sessions > 0)) {
    return <ChartEmpty message="No attendance sessions in the last 7 days" />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200/70" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip />
        <Legend />
        <Bar
          dataKey="sessions"
          name="Sessions"
          fill="#2563eb"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HrAttendanceHoursChart({
  items,
}: {
  items: HrAttendanceDailyTrendDto[];
}) {
  const data = items.map((item) => ({
    label: formatShortDate(item.date),
    hours: Number((item.totalWorkedMinutes / 60).toFixed(1)),
  }));

  if (!data.some((item) => item.hours > 0)) {
    return <ChartEmpty message="No worked hours recorded in the last 7 days" />;
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200/70" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip formatter={(value: number) => [`${value}h`, 'Worked hours']} />
        <Legend />
        <Line
          type="monotone"
          dataKey="hours"
          name="Worked hours"
          stroke="#0d9488"
          strokeWidth={2}
          dot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function HrAttendanceChartsSection({
  dailyTrend,
}: {
  dailyTrend: HrAttendanceDailyTrendDto[];
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader
          title="Sessions (7 days)"
          description="Clock-in sessions recorded per day"
        />
        <CardBody>
          <HrAttendanceSessionsChart items={dailyTrend} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader
          title="Worked hours (7 days)"
          description="Total time logged across all sessions"
        />
        <CardBody>
          <HrAttendanceHoursChart items={dailyTrend} />
        </CardBody>
      </Card>
    </div>
  );
}
