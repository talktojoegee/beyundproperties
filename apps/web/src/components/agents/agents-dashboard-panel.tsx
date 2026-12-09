'use client';

import dynamic from 'next/dynamic';

const AgentsBricklineDashboard = dynamic(
  () =>
    import('./agents-brickline-dashboard').then(
      (mod) => mod.AgentsBricklineDashboard,
    ),
  {
    ssr: false,
    loading: () => <AgentsDashboardSkeleton />,
  },
);

function AgentsDashboardSkeleton() {
  return (
    <div className="agents-brickline animate-pulse space-y-4">
      <div className="h-10 w-full max-w-xl rounded-full bg-stone-200/80 dark:bg-stone-700/50" />
      <div className="h-12 w-64 rounded-xl bg-stone-200/80 dark:bg-stone-700/50" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-48 rounded-3xl bg-stone-200/80 lg:col-span-4 dark:bg-stone-700/50" />
        <div className="h-48 rounded-3xl bg-stone-200/80 lg:col-span-4 dark:bg-stone-700/50" />
        <div className="h-48 rounded-3xl bg-stone-200/80 lg:col-span-4 dark:bg-stone-700/50" />
        <div className="h-64 rounded-3xl bg-stone-200/80 lg:col-span-12 dark:bg-stone-700/50" />
      </div>
    </div>
  );
}

export function AgentsDashboardPanel() {
  return <AgentsBricklineDashboard />;
}
