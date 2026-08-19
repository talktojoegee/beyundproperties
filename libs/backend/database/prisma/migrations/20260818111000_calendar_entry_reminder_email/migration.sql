-- Track when a calendar email reminder was dispatched (null = pending / not configured).
ALTER TABLE "calendar_entries"
ADD COLUMN "reminder_email_sent_at" TIMESTAMPTZ(6);

CREATE INDEX "idx_calendar_entries_reminder_dispatch"
ON "calendar_entries" ("reminder_email_sent_at", "start_at")
WHERE "reminder_minutes_before" IS NOT NULL;
