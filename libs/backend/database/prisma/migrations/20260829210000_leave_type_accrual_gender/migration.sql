-- CreateEnum
CREATE TYPE "HrLeaveGenderApplicability" AS ENUM ('both', 'male', 'female');

-- CreateEnum
CREATE TYPE "HrLeaveAccrualFrequency" AS ENUM ('weekly', 'monthly', 'annual');

-- AlterTable
ALTER TABLE "hr_leave_types"
ADD COLUMN "is_accruable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "gender_applicability" "HrLeaveGenderApplicability" NOT NULL DEFAULT 'both',
ADD COLUMN "accrual_frequency" "HrLeaveAccrualFrequency",
ADD COLUMN "accrual_days" DECIMAL(5,2);

-- Backfill standard leave policies for existing tenants
UPDATE "hr_leave_types"
SET "gender_applicability" = 'female'
WHERE lower("name") LIKE '%maternity%';

UPDATE "hr_leave_types"
SET "gender_applicability" = 'male'
WHERE lower("name") LIKE '%paternity%';

UPDATE "hr_leave_types"
SET
  "is_accruable" = true,
  "accrual_frequency" = 'monthly',
  "accrual_days" = 1.75
WHERE lower("name") LIKE '%annual%';
