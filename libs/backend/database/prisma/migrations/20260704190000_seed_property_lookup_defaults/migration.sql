-- Seed default property kind options for tenants that have none yet.
INSERT INTO property_kind_options (
  id, tenant_id, slug, label, description, sort_order, is_system, is_active, created_at, updated_at
)
SELECT
  gen_random_uuid(),
  t.id,
  defaults.slug,
  defaults.label,
  defaults.description,
  defaults.sort_order,
  true,
  true,
  NOW(),
  NOW()
FROM tenants t
CROSS JOIN (
  VALUES
    ('residential', 'Residential', 'Houses, apartments, and other dwellings', 0),
    ('commercial', 'Commercial', 'Offices, retail, and business premises', 1),
    ('land', 'Land', 'Vacant plots and development sites', 2),
    ('mixed_use', 'Mixed-use', 'Combined residential and commercial use', 3)
) AS defaults(slug, label, description, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM property_kind_options k WHERE k.tenant_id = t.id
);

-- Seed default property category options for tenants that have none yet.
INSERT INTO property_category_options (
  id, tenant_id, slug, label, description, sort_order, is_system, is_active, created_at, updated_at
)
SELECT
  gen_random_uuid(),
  t.id,
  defaults.slug,
  defaults.label,
  NULL,
  defaults.sort_order,
  true,
  true,
  NOW(),
  NOW()
FROM tenants t
CROSS JOIN (
  VALUES
    ('apartment', 'Apartment', 0),
    ('duplex', 'Duplex', 1),
    ('office', 'Office', 2),
    ('shop', 'Shop', 3),
    ('warehouse', 'Warehouse', 4),
    ('house', 'House', 5),
    ('bungalow', 'Bungalow', 6),
    ('penthouse', 'Penthouse', 7),
    ('studio', 'Studio', 8),
    ('townhouse', 'Townhouse', 9)
) AS defaults(slug, label, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM property_category_options c WHERE c.tenant_id = t.id
);
