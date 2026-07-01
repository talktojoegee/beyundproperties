CREATE TABLE IF NOT EXISTS "property_status_options" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "slug" VARCHAR(50) NOT NULL,
  "label" VARCHAR(100) NOT NULL,
  "color" VARCHAR(20) NOT NULL DEFAULT 'gray',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "is_system" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "property_status_options_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "property_status_options_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "uq_property_status_options_tenant_slug"
  ON "property_status_options" ("tenant_id", "slug");
CREATE INDEX IF NOT EXISTS "idx_property_status_options_tenant"
  ON "property_status_options" ("tenant_id");

ALTER TABLE "properties"
  ALTER COLUMN "status" TYPE VARCHAR(50) USING "status"::text,
  ALTER COLUMN "status" SET DEFAULT 'active';

DROP TYPE IF EXISTS "PropertyStatus";

INSERT INTO "property_status_options" (
  "id", "tenant_id", "slug", "label", "color", "sort_order", "is_default", "is_system"
)
SELECT
  gen_random_uuid(),
  t."id",
  s.slug,
  s.label,
  s.color,
  s.sort_order,
  s.is_default,
  s.is_system
FROM "tenants" t
CROSS JOIN (
  VALUES
    ('active', 'Active', 'green', 0, true, true),
    ('inactive', 'Inactive', 'gray', 1, false, false),
    ('under_transaction', 'Under Transaction', 'amber', 2, false, false),
    ('sold', 'Sold', 'blue', 3, false, false),
    ('rented', 'Rented', 'violet', 4, false, false),
    ('closed', 'Closed', 'gray', 5, false, false),
    ('archived', 'Archived', 'red', 6, false, true)
) AS s(slug, label, color, sort_order, is_default, is_system)
ON CONFLICT ("tenant_id", "slug") DO NOTHING;
