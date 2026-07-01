export const HR_EMPLOYEE_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'terminated', label: 'Terminated' },
  { value: 'on_leave', label: 'On leave' },
] as const;

export const HR_EMPLOYEE_DOCUMENT_TYPES = [
  { value: 'profile_picture', label: 'Profile picture' },
  { value: 'resume', label: 'Resume' },
  { value: 'document', label: 'Document' },
] as const;

export type HrEmployeeDocumentType =
  (typeof HR_EMPLOYEE_DOCUMENT_TYPES)[number]['value'];

export const HR_EMPLOYEE_GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
] as const;

export const HR_EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full time' },
  { value: 'part_time', label: 'Part time' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Intern' },
  { value: 'temporary', label: 'Temporary' },
] as const;

export const HR_TAX_STATUSES = [
  { value: 'registered', label: 'Registered' },
  { value: 'exempt', label: 'Exempt' },
  { value: 'pending', label: 'Pending' },
] as const;

export function getHrEmploymentTypeLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    HR_EMPLOYMENT_TYPES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getHrGenderLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    HR_EMPLOYEE_GENDERS.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

export function getHrTaxStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    HR_TAX_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}

import { LEAVE_NAV_OPERATIONS } from './leave.constants';

export type HrNavItem = {
  id: string;
  label: string;
  href: string;
  children?: HrNavItem[];
  /** When set, this item is a paid addon feature (shown under Premium) */
  premiumAddonSlug?: string;
};

/** HR sidebar — core HR plus paid add-on links (Media is a separate top-level add-on). */
export const HR_NAV_OPERATIONS: HrNavItem[] = [
  { id: 'hr-overview', label: 'Dashboard', href: '/hr' },
  { id: 'hr-employees', label: 'Employees', href: '/hr/employees' },
  { id: 'hr-departments', label: 'Departments', href: '/hr/departments' },
  {
    id: 'hr-public-holidays',
    label: 'Public holidays',
    href: '/hr/public-holidays',
  },
  {
    id: 'hr-leave',
    label: 'Leave management',
    href: '/leave',
    premiumAddonSlug: 'leave',
    children: LEAVE_NAV_OPERATIONS,
  },
  {
    id: 'hr-payroll',
    label: 'Payroll',
    href: '/payroll',
    premiumAddonSlug: 'payroll',
  },
];

export function flattenHrNav(
  items: HrNavItem[] = HR_NAV_OPERATIONS,
): HrNavItem[] {
  return items.flatMap((item) =>
    item.children?.length
      ? [{ id: item.id, label: item.label, href: item.href }, ...item.children]
      : [item],
  );
}
