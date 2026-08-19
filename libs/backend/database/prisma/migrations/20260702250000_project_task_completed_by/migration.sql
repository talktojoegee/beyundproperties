ALTER TABLE "project_tasks"
  ADD COLUMN "completed_by_membership_id" UUID;

ALTER TABLE "project_tasks"
  ADD CONSTRAINT "project_tasks_completed_by_membership_id_fkey"
  FOREIGN KEY ("completed_by_membership_id") REFERENCES "tenant_memberships"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
