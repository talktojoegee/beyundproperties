-- AlterTable
ALTER TABLE "hr_employees" ADD COLUMN "user_id" UUID;

-- CreateIndex
CREATE INDEX "idx_hr_employees_user" ON "hr_employees"("user_id");

-- AddForeignKey
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
