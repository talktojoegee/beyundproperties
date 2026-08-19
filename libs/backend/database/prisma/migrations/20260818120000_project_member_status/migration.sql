-- CreateEnum
CREATE TYPE "ProjectMemberStatus" AS ENUM ('active', 'disengaged');

-- AlterTable
ALTER TABLE "project_members"
ADD COLUMN "status" "ProjectMemberStatus" NOT NULL DEFAULT 'active',
ADD COLUMN "disengaged_at" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX "idx_project_members_project_status" ON "project_members"("project_id", "status");
