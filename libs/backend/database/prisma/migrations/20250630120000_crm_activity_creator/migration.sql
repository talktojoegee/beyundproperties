-- AlterTable
ALTER TABLE "crm_activities" ADD COLUMN "created_by_membership_id" UUID;

-- CreateIndex
CREATE INDEX "idx_crm_activities_created_by" ON "crm_activities"("created_by_membership_id");

-- AddForeignKey
ALTER TABLE "crm_activities" ADD CONSTRAINT "crm_activities_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
