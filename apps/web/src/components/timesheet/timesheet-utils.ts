import { TIMESHEET_PERIOD_STATUSES } from '@saas/constants';

export function formatMinutes(totalMinutes: number) {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function timesheetStatusLabel(status: string) {
  return (
    TIMESHEET_PERIOD_STATUSES.find((item) => item.value === status)?.label ??
    status
  );
}

export function timesheetStatusTone(status: string) {
  switch (status) {
    case 'submitted':
      return 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30';
    case 'approved':
      return 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/30';
    case 'rejected':
      return 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/30';
    case 'locked':
      return 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-500/10 dark:text-slate-200 dark:ring-white/10';
    default:
      return 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-200 dark:ring-sky-500/30';
  }
}

export function formatClockRange(startAt: string, endAt: string | null) {
  const start = new Date(startAt).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  if (!endAt) return `${start} → now`;
  const end = new Date(endAt).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${start} → ${end}`;
}
