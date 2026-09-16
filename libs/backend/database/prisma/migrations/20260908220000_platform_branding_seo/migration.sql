-- Platform-wide branding & SEO (landing defaults; tenant fallback logo)
ALTER TABLE "platform_config"
  ADD COLUMN IF NOT EXISTS "logo_url" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "favicon_url" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "og_image_url" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "meta_title" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "meta_description" VARCHAR(320),
  ADD COLUMN IF NOT EXISTS "keywords" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "allow_indexing" BOOLEAN NOT NULL DEFAULT true;
