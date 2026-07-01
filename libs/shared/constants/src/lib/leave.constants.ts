export type LeaveNavItem = {
  id: string;
  label: string;
  href: string;
};

/** Leave management sub-menu (nested under HR → Leave management). */
export const LEAVE_NAV_OPERATIONS: LeaveNavItem[] = [
  { id: 'leave-overview', label: 'Dashboard', href: '/leave' },
  {
    id: 'leave-applications',
    label: 'Applications',
    href: '/leave/applications',
  },
  { id: 'leave-my-requests', label: 'My requests', href: '/leave/my-requests' },
  { id: 'leave-approvals', label: 'Approvals', href: '/leave/approvals' },
  { id: 'leave-balances', label: 'Balances', href: '/leave/balances' },
  { id: 'leave-types', label: 'Leave types', href: '/leave/types' },
  { id: 'leave-calendar', label: 'Calendar', href: '/leave/calendar' },
];

export const HR_PAY_FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'annually', label: 'Annually' },
] as const;

export const HR_LEAVE_APPLICATION_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const DEFAULT_LEAVE_TYPES = [
  { name: 'Annual leave', defaultDays: 21, isPaid: true },
  { name: 'Sick leave', defaultDays: 10, isPaid: true },
  { name: 'Unpaid leave', defaultDays: 0, isPaid: false },
  { name: 'Maternity leave', defaultDays: 90, isPaid: true },
  { name: 'Paternity leave', defaultDays: 14, isPaid: true },
] as const;
