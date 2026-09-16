/** Default expected work day length when settings are unavailable (8 hours). */
export const HR_STANDARD_WORK_MINUTES = 480;

export const HR_ATTENDANCE_ENTRY_STATUSES = [
  { value: 'open', label: 'In progress' },
  { value: 'closed', label: 'Completed' },
] as const;

export const HR_DEFAULT_WORK_DAY_START = '09:00';
export const HR_DEFAULT_WORK_DAY_END = '17:00';
export const HR_DEFAULT_ATTENDANCE_TIMEZONE = 'Africa/Lagos';

export const HR_ATTENDANCE_TIMEZONE_OPTIONS = [
  { value: 'Africa/Lagos', label: 'West Africa (Lagos)' },
  { value: 'Africa/Johannesburg', label: 'South Africa (Johannesburg)' },
  { value: 'Europe/London', label: 'UK (London)' },
  { value: 'America/New_York', label: 'US Eastern' },
  { value: 'UTC', label: 'UTC' },
] as const;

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
import { TIMESHEET_NAV_OPERATIONS } from './timesheet.constants';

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
    id: 'hr-timesheet',
    label: 'Timesheet',
    href: '/timesheet',
    premiumAddonSlug: 'timesheet',
    children: TIMESHEET_NAV_OPERATIONS.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
    })),
  },
  {
    id: 'hr-leave',
    label: 'Leave management',
    href: '/leave',
    premiumAddonSlug: 'leave',
    children: LEAVE_NAV_OPERATIONS.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
    })),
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
