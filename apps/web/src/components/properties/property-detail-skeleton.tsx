'use client';

export function PropertyDetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="aspect-[21/9] max-h-[28rem] rounded-[1.75rem] bg-slate-200/80 dark:bg-slate-800" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 min-w-[7.5rem] flex-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
        <div className="space-y-5">
          <div className="h-48 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
          <div className="h-40 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
          <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
        </div>
        <div className="space-y-5">
          <div className="h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
          <div className="h-40 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
