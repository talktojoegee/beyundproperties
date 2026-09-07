-- In-app notifications (cross-addon inbox)
CREATE TABLE IF NOT EXISTS "in_app_notifications" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "membership_id" UUID,
  "category" VARCHAR(40) NOT NULL,
  "type" VARCHAR(80) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "body" VARCHAR(500),
  "href" VARCHAR(500),
  "addon_slug" VARCHAR(80),
  "metadata" JSONB,
  "read_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT NOW(),
  CONSTRAINT "in_app_notifications_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "in_app_notifications_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_in_app_notifications_user_tenant_created"
  ON "in_app_notifications" ("user_id", "tenant_id", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "idx_in_app_notifications_user_tenant_read"
  ON "in_app_notifications" ("user_id", "tenant_id", "read_at");
