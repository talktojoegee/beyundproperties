'use client';

import {
  useTenantPortalHome,
  useTenantPortalLeases,
} from '../../lib/tenant-portal';
import { Card, CardBody, CardHeader, formatCurrency } from '@saas/ui';
import {
  formatLeaseDate,
  LeaseStatusBadge,
} from '../properties/tenancy/tenancy-shared';

export function TenantPortalLeasePage() {
  const { data: home, isLoading: homeLoading } = useTenantPortalHome();
  const { data: leases, isLoading } = useTenantPortalLeases();

  if (homeLoading || isLoading) {
    return (
      <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    );
  }

  const current = home?.lease;
  const history = (leases ?? []).filter((item) => item.id !== current?.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          Lease
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Occupancy details as recorded by your property manager.
        </p>
      </div>

      {current ? (
        <Card>
          <CardHeader
            title={`${current.propertyName} · Unit ${current.unitNumber}`}
            action={<LeaseStatusBadge status={current.status} />}
          />
          <CardBody>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Building" value={current.buildingName} />
              <Field label="Address" value={current.propertyAddress || '—'} />
              <Field label="Floor" value={current.floor?.toString() ?? '—'} />
              <Field
                label="Bedrooms"
                value={current.bedrooms?.toString() ?? '—'}
              />
              <Field
                label="Start date"
                value={formatLeaseDate(current.startDate)}
              />
              <Field
                label="End date"
                value={formatLeaseDate(current.endDate)}
              />
              <Field
                label="Annual rent"
                value={formatCurrency(Number(current.rentAmount))}
              />
              <Field
                label="Amount recorded as paid"
                value={formatCurrency(Number(current.amountPaid))}
              />
              <Field
                label="Balance due"
                value={formatCurrency(Number(current.balanceDue))}
              />
            </dl>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="p-6 text-sm text-slate-500">
            No current lease is assigned to your account.
          </CardBody>
        </Card>
      )}

      {history.length ? (
        <Card>
          <CardHeader title="Previous leases" />
          <CardBody className="space-y-3">
            {history.map((lease) => (
              <div
                key={lease.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/80 px-4 py-3 dark:border-slate-700"
              >
                <div>
                  <p className="text-sm font-medium">
                    {lease.propertyName} · Unit {lease.unitNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatLeaseDate(lease.startDate)} –{' '}
                    {formatLeaseDate(lease.endDate)}
                  </p>
                </div>
                <LeaseStatusBadge status={lease.status} />
              </div>
            ))}
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}
