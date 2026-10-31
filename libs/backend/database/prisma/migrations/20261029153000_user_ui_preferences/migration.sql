-- Per-user appearance preferences (wallpaper / theme)

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "ui_preferences" JSONB NOT NULL DEFAULT '{}';
