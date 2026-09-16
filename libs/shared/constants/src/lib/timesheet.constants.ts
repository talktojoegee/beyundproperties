export type TimesheetNavItem = {
  id: string;
  label: string;
  href: string;
};

/**
 * Timesheet sub-menu (nested under HR → Timesheet), mirrored after Leave.
 * Shown only while the Timesheet addon is active.
 */
export const TIMESHEET_NAV_OPERATIONS: TimesheetNavItem[] = [
  { id: 'timesheet-overview', label: 'Dashboard', href: '/timesheet' },
  {
    id: 'timesheet-my-time',
    label: 'My timesheet',
    href: '/timesheet/my',
  },
  {
    id: 'timesheet-entries',
    label: 'Time entries',
    href: '/timesheet/entries',
  },
  {
    id: 'timesheet-approvals',
    label: 'Approvals',
    href: '/timesheet/approvals',
  },
  {
    id: 'timesheet-team',
    label: 'Team periods',
    href: '/timesheet/team',
  },
  {
    id: 'timesheet-reports',
    label: 'Reports',
    href: '/timesheet/reports',
  },
  {
    id: 'timesheet-settings',
    label: 'Settings',
    href: '/timesheet/settings',
  },
];

export const TIMESHEET_PERIOD_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'locked', label: 'Locked' },
] as const;

export type TimesheetPeriodStatusValue =
  (typeof TIMESHEET_PERIOD_STATUSES)[number]['value'];

export const TIMESHEET_WEEK_START_DAYS = [
  { value: 1, label: 'Monday' },
  { value: 0, label: 'Sunday' },
  { value: 6, label: 'Saturday' },
] as const;

/** Default policy aligned to a standard 5×8 work week. */
export const TIMESHEET_DEFAULTS = {
  weekStartsOn: 1,
  standardDailyMinutes: 480,
  overtimeDailyMinutes: 480,
  overtimeWeeklyMinutes: 2400,
  overtimeMultiplier: 1.5,
  requireManagerApproval: true,
  allowManualEntries: true,
  timezone: 'Africa/Lagos',
} as const;
