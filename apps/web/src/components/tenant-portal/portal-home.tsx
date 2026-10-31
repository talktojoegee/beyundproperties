'use client';

import { useTenantPortalHome } from '../../lib/tenant-portal';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  formatCurrency,
} from '@saas/ui';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CreditCard,
  Home,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import {
  formatLeaseDate,
  LeaseStatusBadge,
} from '../properties/tenancy/tenancy-shared';

function daysCopy(days: number | null) {
  if (days == null) return 'No end date on file';
  if (days < 0)
    return `Ended ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`;
  if (days === 0) return 'Ends today';
  if (days === 1) return '1 day remaining';
  return `${days} days remaining`;
}

export function TenantPortalHome() {
  const { data, isLoading } = useTenantPortalHome();

  if (isLoading || !data) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  const { resident, lease, pendingRenewal, noticePeriodDays, workspace } = data;
  const balance = Number(lease?.balanceDue ?? 0);
  const days = lease?.daysRemaining ?? null;
  const renewalWindow =
    days != null && days >= 0 && days <= data.renewalReminderDays;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {`Good ${greeting()}, ${resident.firstName}`}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your tenancy with {workspace.name}
        </p>
      </div>

      {lease ? (
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Home className="h-4 w-4 text-brand-600" />
                Current tenancy
              </span>
            }
            action={<LeaseStatusBadge status={lease.status} />}
          />
          <CardBody className="space-y-5">
            <div>
              <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {lease.propertyName}
              </p>
              <p className="text-sm text-slate-500">
                {lease.buildingName} · Unit {lease.unitNumber}
                {lease.propertyAddress ? ` · ${lease.propertyAddress}` : ''}
              </p>
            </div>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Term
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {formatLeaseDate(lease.startDate)} –{' '}
                  {formatLeaseDate(lease.endDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Annual rent
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {formatCurrency(Number(lease.rentAmount))}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Balance due
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {formatCurrency(balance)}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  days != null && days <= noticePeriodDays ? 'amber' : 'gray'
                }
                className="inline-flex items-center"
              >
                <CalendarClock className="mr-1 h-3 w-3" />
                {daysCopy(days)}
              </Badge>
              {renewalWindow ? (
                <Badge tone="amber">Renewal window open</Badge>
              ) : null}
              {pendingRenewal ? (
                <Badge tone="gray">Renewal request pending</Badge>
              ) : null}
            </div>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="flex items-start gap-3 p-6">
            <AlertCircle className="mt-0.5 h-5 w-5 text-slate-400" />
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                No active tenancy on file
              </p>
              <p className="mt-1 text-sm text-slate-500">
                If you have just signed, your property manager still needs to
                activate the lease. Contact them if this looks wrong.
              </p>
            </div>
          </CardBody>
        </Card>
      )}

      {balance > 0.009 ? (
        <Card>
          <CardBody className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                Outstanding balance {formatCurrency(balance)}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Pay by the method your property manager agreed (usually bank
                transfer). Recorded receipts appear under Payments after they
                post the payment.
              </p>
            </div>
            <Link href="/portal/payments">
              <Button>
                <CreditCard className="h-4 w-4" />
                View payments
              </Button>
            </Link>
          </CardBody>
        </Card>
      ) : null}

      {lease?.status === 'active' ? (
        <Card>
          <CardBody className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                {pendingRenewal
                  ? 'Your renewal request is with the property manager'
                  : renewalWindow
                    ? 'Your lease is approaching expiry'
                    : 'Stay on after the current term'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {pendingRenewal
                  ? `Requested ${pendingRenewal.requestedTermMonths} months. You will be notified once it is reviewed.`
                  : `Notice period is ${noticePeriodDays} days. Submit a renewal request and your manager will confirm the new end date.`}
              </p>
            </div>
            <Link href="/portal/renew">
              <Button variant={pendingRenewal ? 'outline' : 'secondary'}>
                <RefreshCw className="h-4 w-4" />
                {pendingRenewal ? 'View request' : 'Request renewal'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
