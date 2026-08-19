-- Mark core lifecycle statuses as system (non-editable / non-deletable).
UPDATE "property_status_options"
SET "is_system" = true
WHERE "slug" IN ('active', 'sold', 'rented', 'closed', 'archived');
