export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4"
    >
      <span className="sr-only">Loading page</span>
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 rounded-full border-2 border-brand-500/20" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-600 border-r-brand-400" />
      </div>
      <div className="h-1.5 w-40 overflow-hidden rounded-full bg-brand-500/15">
        <div className="request-progress-bar is-active h-full bg-gradient-to-r from-brand-400 via-brand-600 to-brand-400" />
      </div>
    </div>
  );
}
