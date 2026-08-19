-- Properties portfolio addon catalog entry and backfill for existing tenants.

INSERT INTO "addons" (
  "id",
  "slug",
  "name",
  "version",
  "description",
  "price",
  "is_core",
  "created_at",
  "updated_at"
)
SELECT
  gen_random_uuid(),
  'properties',
  'Properties',
  '1.0.0',
  'Portfolio management for buildings, units, owners, and property settings',
  39.00,
  false,
  NOW(),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "addons" WHERE "slug" = 'properties'
);

INSERT INTO "tenant_addons" (
  "id",
  "tenant_id",
  "addon_id",
  "status",
  "config",
  "installed_at",
  "activated_at",
  "created_at",
  "updated_at"
)
SELECT
  gen_random_uuid(),
  t."id",
  a."id",
  'active',
  '{}',
  NOW(),
  NOW(),
  NOW(),
  NOW()
FROM "tenants" t
CROSS JOIN "addons" a
WHERE a."slug" = 'properties'
  AND NOT EXISTS (
    SELECT 1
    FROM "tenant_addons" ta
    WHERE ta."tenant_id" = t."id"
      AND ta."addon_id" = a."id"
  );
