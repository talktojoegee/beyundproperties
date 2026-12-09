'use client';

import { cn } from '@saas/ui';
import {
  ArrowUpRight,
  Bell,
  Building2,
  CheckCircle2,
  Home,
  TrendingUp,
} from 'lucide-react';

function MiniBar({ height }: { height: string }) {
  return (
    <div
      className="w-full rounded-t bg-brand-600 dark:bg-brand-500"
      style={{ height }}
    />
  );
}

export function DashboardMockup({ className }: { className?: string }) {
  return (
    <div
      className={cn('relative mx-auto w-full max-w-2xl', className)}
      aria-hidden
    >
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-slate-700/80">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="mx-auto rounded-full bg-slate-100 px-4 py-1 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            portfolio.myworkspace.ng
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rent collected this month
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    ₦12.4M
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <TrendingUp size={12} />
                  +18%
                </span>
              </div>
              <div className="flex h-24 items-end gap-2">
                <MiniBar height="45%" />
                <MiniBar height="62%" />
                <MiniBar height="52%" />
                <MiniBar height="78%" />
                <MiniBar height="68%" />
                <MiniBar height="88%" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-950/50">
                <Home className="mb-2 h-4 w-4 text-brand-600" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  92%
                </p>
                <p className="text-xs text-slate-500">Occupancy</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-950/50">
                <Building2 className="mb-2 h-4 w-4 text-indigo-600" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  48
                </p>
                <p className="text-xs text-slate-500">Active units</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Needs attention
                </p>
                <Bell className="h-4 w-4 text-amber-500" />
              </div>
              <div className="space-y-2">
                {[
                  'Lease renewal — Unit B4',
                  'Rent overdue — Lekki Court',
                  'Vacancy — 2-bed duplex',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60"
                  >
                    <span className="text-slate-700 dark:text-slate-200">
                      {item}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                    Tenant onboarded
                  </p>
                  <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/80">
                    Lease signed and portal access sent for Unit A12.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -left-6 top-16 hidden w-40 rounded-xl border border-slate-200 bg-white p-3 shadow-md dark:border-slate-700 dark:bg-slate-900 lg:block">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Property modules
        </p>
        <div className="mt-2 space-y-1 text-xs font-medium text-slate-800 dark:text-slate-100">
          <p>Listings</p>
          <p>Tenancy</p>
          <p>Collections</p>
        </div>
      </div>

      <div className="absolute -right-4 bottom-8 hidden w-44 rounded-xl border border-slate-200 bg-white p-3 shadow-md dark:border-slate-700 dark:bg-slate-900 lg:block">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          AI insight
        </p>
        <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          Occupancy is up 6% this quarter. Review renewals due in 30 days.
        </p>
      </div>
    </div>
  );
}
