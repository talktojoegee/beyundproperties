'use client';

import { cn } from '@saas/ui';
import {
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Package,
  TrendingUp,
  Users,
} from 'lucide-react';

function MiniBar({ height, delay }: { height: string; delay: string }) {
  return (
    <div
      className="w-full rounded-t bg-gradient-to-t from-brand-600 to-brand-400 motion-safe:animate-pulse dark:from-brand-500 dark:to-orange-400"
      style={{ height, animationDelay: delay }}
    />
  );
}

export function DashboardMockup({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative mx-auto w-full max-w-2xl motion-safe:animate-[float_6s_ease-in-out_infinite]',
        className,
      )}
      aria-hidden
    >
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-500/20 via-indigo-500/10 to-sky-400/20 blur-2xl" />
      <div className="relative overflow-hidden rounded-[1.75rem] border border-white/60 bg-white/80 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex items-center gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-slate-700/80">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="mx-auto rounded-full bg-slate-100 px-4 py-1 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            workspace.saasproperties.com
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Revenue overview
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
                <MiniBar height="45%" delay="0ms" />
                <MiniBar height="62%" delay="120ms" />
                <MiniBar height="52%" delay="240ms" />
                <MiniBar height="78%" delay="360ms" />
                <MiniBar height="68%" delay="480ms" />
                <MiniBar height="88%" delay="600ms" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-950/50">
                <Users className="mb-2 h-4 w-4 text-brand-600" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  148
                </p>
                <p className="text-xs text-slate-500">Active users</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-950/50">
                <Package className="mb-2 h-4 w-4 text-indigo-600" />
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  326
                </p>
                <p className="text-xs text-slate-500">Open shipments</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-700 dark:bg-slate-950/50">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Pending approvals
                </p>
                <Bell className="h-4 w-4 text-amber-500" />
              </div>
              <div className="space-y-2">
                {[
                  'Expense claim — Operations',
                  'Leave request — HR',
                  'Payment request — Finance',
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
                    Workflow completed
                  </p>
                  <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/80">
                    Procurement request approved across 4 steps.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -left-6 top-16 hidden w-40 rounded-2xl border border-white/60 bg-white/90 p-3 shadow-xl motion-safe:animate-[float_7s_ease-in-out_infinite] dark:border-white/10 dark:bg-slate-900/90 lg:block">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Active addons
        </p>
        <div className="mt-2 space-y-1 text-xs font-medium text-slate-800 dark:text-slate-100">
          <p>CRM</p>
          <p>Workflow</p>
          <p>Logistics</p>
        </div>
      </div>

      <div className="absolute -right-4 bottom-8 hidden w-44 rounded-2xl border border-white/60 bg-white/90 p-3 shadow-xl motion-safe:animate-[float_5.5s_ease-in-out_infinite] dark:border-white/10 dark:bg-slate-900/90 lg:block">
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
