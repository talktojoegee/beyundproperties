-- Expand calendar entry categories for property operations.

ALTER TYPE "CalendarEntryCategory" ADD VALUE IF NOT EXISTS 'property';
ALTER TYPE "CalendarEntryCategory" ADD VALUE IF NOT EXISTS 'maintenance';
ALTER TYPE "CalendarEntryCategory" ADD VALUE IF NOT EXISTS 'meeting';
ALTER TYPE "CalendarEntryCategory" ADD VALUE IF NOT EXISTS 'finance';
ALTER TYPE "CalendarEntryCategory" ADD VALUE IF NOT EXISTS 'compliance';
ALTER TYPE "CalendarEntryCategory" ADD VALUE IF NOT EXISTS 'travel';
