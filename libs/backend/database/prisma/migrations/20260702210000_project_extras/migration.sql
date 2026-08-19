ALTER TABLE "projects"
  ADD COLUMN "completed_by_membership_id" UUID,
  ADD COLUMN "manager_employee_id" UUID,
  ADD COLUMN "progress_percent" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "color" VARCHAR(7),
  ADD COLUMN "estimated_cost" DECIMAL(15,2),
  ADD COLUMN "actual_cost" DECIMAL(15,2),
  ADD COLUMN "currency" VARCHAR(3) NOT NULL DEFAULT 'NGN';

CREATE INDEX "idx_projects_manager" ON "projects"("manager_employee_id");

ALTER TABLE "projects"
  ADD CONSTRAINT "projects_completed_by_membership_id_fkey"
    FOREIGN KEY ("completed_by_membership_id") REFERENCES "tenant_memberships"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "projects"
  ADD CONSTRAINT "projects_manager_employee_id_fkey"
    FOREIGN KEY ("manager_employee_id") REFERENCES "hr_employees"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
