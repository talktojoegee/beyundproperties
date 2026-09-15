-- Public contact + social fields for landing Contact Us (editable from Control Centre)
ALTER TABLE "platform_config"
  ADD COLUMN IF NOT EXISTS "contact_phone" VARCHAR(40),
  ADD COLUMN IF NOT EXISTS "contact_email" VARCHAR(160),
  ADD COLUMN IF NOT EXISTS "contact_address" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "social_twitter" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "social_facebook" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "social_instagram" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "social_linkedin" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "social_youtube" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "social_whatsapp" VARCHAR(40);
