-- Calendar entries for events and reminders.

CREATE TYPE "CalendarEntryType" AS ENUM ('event', 'reminder');
CREATE TYPE "CalendarEntryCategory" AS ENUM ('work', 'personal', 'schedule');

CREATE TABLE "calendar_entries" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "title" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "type" "CalendarEntryType" NOT NULL DEFAULT 'event',
  "category" "CalendarEntryCategory" NOT NULL DEFAULT 'work',
  "start_at" TIMESTAMPTZ(6) NOT NULL,
  "end_at" TIMESTAMPTZ(6) NOT NULL,
  "all_day" BOOLEAN NOT NULL DEFAULT false,
  "location" VARCHAR(255),
  "reminder_minutes_before" INTEGER,
  "color" VARCHAR(32),
  "created_by_membership_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,

  CONSTRAINT "calendar_entries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_calendar_entries_tenant_range"
  ON "calendar_entries"("tenant_id", "start_at", "end_at");

ALTER TABLE "calendar_entries"
  ADD CONSTRAINT "calendar_entries_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "calendar_entries"
  ADD CONSTRAINT "calendar_entries_created_by_membership_id_fkey"
  FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
