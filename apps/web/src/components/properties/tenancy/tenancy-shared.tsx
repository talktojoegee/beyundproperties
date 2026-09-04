'use client';

import { LeaseDto, LeaseStatusDto } from '@saas/types';
import { Badge, formatCurrency } from '@saas/ui';

export const LEASE_STATUS_OPTIONS: Array<{
  value: LeaseStatusDto | '';
  label: string;
}> = [
  { value: '', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
  { value: 'terminated', label: 'Terminated' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const LEASE_PAYMENT_METHOD_OPTIONS = [
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'other', label: 'Other' },
] as const;

export function leaseStatusTone(
  status: LeaseStatusDto,
): 'gray' | 'green' | 'amber' | 'red' {
  switch (status) {
    case 'active':
      return 'green';
    case 'draft':
      return 'amber';
    case 'terminated':
    case 'cancelled':
      return 'red';
    case 'expired':
    default:
      return 'gray';
  }
}

export function LeaseStatusBadge({ status }: { status: LeaseStatusDto }) {
  return (
    <Badge tone={leaseStatusTone(status)} className="capitalize">
      {status}
    </Badge>
  );
}

export function formatLeaseDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatLeaseAmount(value: string | null | undefined) {
  if (!value) return '—';
  const amount = Number(value);
  if (Number.isNaN(amount)) return value;
  return formatCurrency(amount);
}

export function residentDisplayName(resident: {
  firstName: string;
  middleName?: string | null;
  lastName: string;
}) {
  return (
    [resident.firstName, resident.middleName, resident.lastName]
      .filter(Boolean)
      .join(' ')
      .trim() || '—'
  );
}

export function daysUntilDate(value: string | null | undefined) {
  if (!value) return null;
  const target = new Date(`${value}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isRenewalDue(lease: LeaseDto, withinDays = 90) {
  if (lease.status !== 'active' || !lease.endDate) return false;
  const days = daysUntilDate(lease.endDate);
  return days !== null && days >= 0 && days <= withinDays;
}

export function needsLeasePayment(lease: LeaseDto) {
  if (lease.status !== 'active') return false;
  if (Number(lease.balanceDue) > 0.009) return true;
  if (lease.depositAmount == null || lease.depositAmount === '') return false;
  // Legacy: unpaid deposit-style amount when fee lines are absent.
  if ((lease.feeLineItems?.length ?? 0) > 0) return false;
  const paidNow = Number(lease.depositAmount);
  const recorded = Number(lease.amountPaid);
  if (Number.isNaN(paidNow) || Number.isNaN(recorded)) return false;
  return recorded < paidNow - 0.009;
}
