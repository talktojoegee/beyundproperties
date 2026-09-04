-- Expand residents for Nigeria tenant registration profile
ALTER TABLE "residents"
  ADD COLUMN IF NOT EXISTS "middle_name" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "alternate_phone" VARCHAR(50),
  ADD COLUMN IF NOT EXISTS "profile" JSONB NOT NULL DEFAULT '{}';
