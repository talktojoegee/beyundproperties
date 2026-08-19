CREATE TABLE "project_task_assignees" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "task_id" UUID NOT NULL,
  "employee_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "project_task_assignees_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_project_task_assignees_task_employee"
  ON "project_task_assignees"("task_id", "employee_id");

CREATE INDEX "idx_project_task_assignees_employee"
  ON "project_task_assignees"("employee_id");

ALTER TABLE "project_task_assignees"
  ADD CONSTRAINT "project_task_assignees_task_id_fkey"
  FOREIGN KEY ("task_id") REFERENCES "project_tasks"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_task_assignees"
  ADD CONSTRAINT "project_task_assignees_employee_id_fkey"
  FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "project_task_assignees" ("task_id", "employee_id")
SELECT "id", "assignee_employee_id"
FROM "project_tasks"
WHERE "assignee_employee_id" IS NOT NULL;

DROP INDEX IF EXISTS "idx_project_tasks_assignee";

ALTER TABLE "project_tasks" DROP COLUMN "assignee_employee_id";
