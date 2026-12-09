'use client';

export function AuthDashboardPreview() {
  const bars = [38, 52, 44, 68, 58, 76, 62];

  return (
    <div className="relative mt-8 w-full max-w-lg">
      <div className="rounded-2xl bg-white p-4 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-900">
            Rent collections
          </p>
          <div className="flex items-center gap-3 text-[10px] text-slate-500">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-brand-600" />
              Collected
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-slate-200" />
              Outstanding
            </span>
          </div>
        </div>
        <div className="flex h-28 items-end gap-2">
          {bars.map((height, index) => (
            <div key={index} className="flex flex-1 flex-col justify-end gap-1">
              <div
                className="w-full rounded-t bg-brand-600"
                style={{ height: `${height}%` }}
              />
              <div
                className="w-full rounded-t bg-slate-200"
                style={{ height: `${Math.max(18, height - 22)}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -right-2 -bottom-4 w-44 sm:-right-6 sm:w-48">
        <div className="rounded-2xl bg-white p-4 shadow-lg">
          <p className="mb-3 text-sm font-semibold text-slate-900">
            Portfolio mix
          </p>
          <div className="flex items-center gap-3">
            <div
              className="relative h-16 w-16 shrink-0 rounded-full"
              style={{
                background:
                  'conic-gradient(#c00000 0 48%, #e2e8f0 48% 72%, #94a3b8 72% 100%)',
              }}
            >
              <div className="absolute inset-2 rounded-full bg-white" />
            </div>
            <div className="space-y-1 text-[10px] text-slate-600">
              <p className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-600" />
                Residential
              </p>
              <p className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-200" />
                Commercial
              </p>
              <p className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                Land
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthWorkflowPreview() {
  const steps = ['Listing', 'Lease', 'Tenant', 'Collections'];

  return (
    <div className="mt-8 w-full max-w-lg rounded-2xl bg-white p-5 shadow-lg">
      <p className="text-sm font-semibold text-slate-900">
        Property operations
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700">
              {step}
            </span>
            {index < steps.length - 1 ? (
              <span className="text-slate-300">→</span>
            ) : null}
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
          <p className="font-semibold">92% occupied</p>
          <p className="mt-1 text-emerald-700/80">Across 48 units</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-3 text-amber-900">
          <p className="font-semibold">6 renewals</p>
          <p className="mt-1 text-amber-800/80">Due in 30 days</p>
        </div>
      </div>
    </div>
  );
}

export function AuthAddonsPreview() {
  const addons = [
    'Properties',
    'Tenancy',
    'Ownership',
    'CRM & Leads',
    'Accounting',
  ];

  return (
    <div className="mt-8 w-full max-w-lg rounded-2xl bg-white p-5 shadow-lg">
      <p className="text-sm font-semibold text-slate-900">
        Your property suite
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Core real estate tools included for your team.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {addons.map((addon) => (
          <span
            key={addon}
            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            {addon}
          </span>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500">
        Listings, tenants, owners, and rent — one connected workspace.
      </div>
    </div>
  );
}
