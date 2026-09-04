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

export const LEAVE_GENDER_APPLICABILITY = [
  { value: 'both', label: 'All employees' },
  { value: 'male', label: 'Male employees only' },
  { value: 'female', label: 'Female employees only' },
] as const;

export const LEAVE_ACCRUAL_FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annually' },
] as const;

export type LeaveGenderApplicabilityValue =
  (typeof LEAVE_GENDER_APPLICABILITY)[number]['value'];

export type LeaveAccrualFrequencyValue =
  (typeof LEAVE_ACCRUAL_FREQUENCIES)[number]['value'];

export const DEFAULT_LEAVE_TYPES = [
  {
    name: 'Annual leave',
    defaultDays: 21,
    isPaid: true,
    isAccruable: true,
    genderApplicability: 'both' as const,
    accrualFrequency: 'monthly' as const,
    accrualDays: 1.75,
  },
  {
    name: 'Sick leave',
    defaultDays: 10,
    isPaid: true,
    isAccruable: false,
    genderApplicability: 'both' as const,
    accrualFrequency: null,
    accrualDays: null,
  },
  {
    name: 'Unpaid leave',
    defaultDays: 0,
    isPaid: false,
    isAccruable: false,
    genderApplicability: 'both' as const,
    accrualFrequency: null,
    accrualDays: null,
  },
  {
    name: 'Maternity leave',
    defaultDays: 90,
    isPaid: true,
    isAccruable: false,
    genderApplicability: 'female' as const,
    accrualFrequency: null,
    accrualDays: null,
  },
  {
    name: 'Paternity leave',
    defaultDays: 14,
    isPaid: true,
    isAccruable: false,
    genderApplicability: 'male' as const,
    accrualFrequency: null,
    accrualDays: null,
  },
] as const;
