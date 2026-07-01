ALTER TABLE "hr_employees"
  ADD COLUMN "gender" VARCHAR(30),
  ADD COLUMN "nationality" VARCHAR(100),
  ADD COLUMN "employment_type" VARCHAR(50),
  ADD COLUMN "education_level" VARCHAR(100),
  ADD COLUMN "degree" VARCHAR(255),
  ADD COLUMN "address_line1" VARCHAR(255),
  ADD COLUMN "address_line2" VARCHAR(255),
  ADD COLUMN "city" VARCHAR(100),
  ADD COLUMN "postal_code" VARCHAR(20),
  ADD COLUMN "tax_number" VARCHAR(100),
  ADD COLUMN "tax_office" VARCHAR(255),
  ADD COLUMN "tax_status" VARCHAR(100);
