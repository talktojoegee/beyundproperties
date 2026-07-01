ALTER TABLE "properties" ADD COLUMN "slug" VARCHAR(255);

WITH base AS (
  SELECT
    id,
    tenant_id,
    created_at,
    trim(both '-' from regexp_replace(lower(coalesce(nullif(trim(name), ''), 'property')), '[^a-z0-9]+', '-', 'g')) AS base_slug
  FROM "properties"
),
numbered AS (
  SELECT
    id,
    CASE
      WHEN count(*) OVER (PARTITION BY tenant_id, base_slug) > 1 THEN
        base_slug || '-' || row_number() OVER (PARTITION BY tenant_id, base_slug ORDER BY created_at, id)
      ELSE base_slug
    END AS slug
  FROM base
)
UPDATE "properties" AS p
SET "slug" = n.slug
FROM numbered AS n
WHERE p.id = n.id;

ALTER TABLE "properties" ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "uq_properties_tenant_slug"
  ON "properties" ("tenant_id", "slug");
