CREATE TABLE "hr_employee_audit_logs" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "action" VARCHAR(50) NOT NULL,
    "summary" TEXT,
    "changes" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hr_employee_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_hr_employee_audit_logs_employee" ON "hr_employee_audit_logs"("tenant_id", "employee_id", "created_at");

ALTER TABLE "hr_employee_audit_logs" ADD CONSTRAINT "hr_employee_audit_logs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_audit_logs" ADD CONSTRAINT "hr_employee_audit_logs_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "hr_employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hr_employee_audit_logs" ADD CONSTRAINT "hr_employee_audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
