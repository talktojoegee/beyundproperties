export type CalendarNavItem = {
  id: string;
  label: string;
  href: string;
};

/** @deprecated Calendar is a single top-level nav item with no sub-menu. */
export const CALENDAR_NAV_OPERATIONS: CalendarNavItem[] = [];

export const CALENDAR_ENTRY_TYPES = [
  { value: 'event', label: 'Event' },
  { value: 'reminder', label: 'Reminder' },
] as const;

export const CALENDAR_ENTRY_CATEGORIES = [
  { value: 'work', label: 'Work', color: 'emerald' },
  { value: 'personal', label: 'Personal', color: 'rose' },
  { value: 'schedule', label: 'Schedule', color: 'brand' },
  { value: 'property', label: 'Property', color: 'sky' },
  { value: 'maintenance', label: 'Maintenance', color: 'amber' },
  { value: 'meeting', label: 'Meeting', color: 'violet' },
  { value: 'finance', label: 'Finance', color: 'teal' },
  { value: 'compliance', label: 'Compliance', color: 'indigo' },
  { value: 'travel', label: 'Travel', color: 'cyan' },
] as const;

export const CALENDAR_REMINDER_OPTIONS = [
  { value: 0, label: 'At time of event' },
  { value: 5, label: '5 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
] as const;

export const CALENDAR_EMAIL_REMINDER_OPTIONS = [
  { value: '', label: 'No email reminder' },
  ...CALENDAR_REMINDER_OPTIONS.map((item) => ({
    value: String(item.value),
    label: item.label,
  })),
] as const;

export type CalendarEntryType =
  (typeof CALENDAR_ENTRY_TYPES)[number]['value'];
export type CalendarEntryCategory =
  (typeof CALENDAR_ENTRY_CATEGORIES)[number]['value'];

export function getCalendarCategoryLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    CALENDAR_ENTRY_CATEGORIES.find((item) => item.value === value)?.label ??
    value
  );
}

export function getCalendarEntryTypeLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    CALENDAR_ENTRY_TYPES.find((item) => item.value === value)?.label ?? value
  );
}
