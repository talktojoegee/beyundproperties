-- Make Reports free and remove Rent Collection + Inspections catalog entries.

UPDATE "addons"
SET
  "price" = 0,
  "description" = 'Free reporting hub with KPIs drawn from your active workspace addons',
  "updated_at" = CURRENT_TIMESTAMP
WHERE "slug" = 'reports';

-- Drop tenant installs / deps for removed addons (idempotent).
DELETE FROM "tenant_addons" ta
USING "addons" a
WHERE a."slug" IN ('rent-collection', 'inspection')
  AND ta."addon_id" = a."id";

DELETE FROM "addon_dependencies" ad
USING "addons" a
WHERE a."slug" IN ('rent-collection', 'inspection')
  AND (ad."addon_id" = a."id" OR ad."depends_on_id" = a."id");

DELETE FROM "addons"
WHERE "slug" IN ('rent-collection', 'inspection');
