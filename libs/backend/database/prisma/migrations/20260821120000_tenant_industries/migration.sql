-- Platform industry catalog (Nigeria corporate sectors) + tenant industry

CREATE TABLE IF NOT EXISTS "industries" (
  "id" VARCHAR(64) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "industries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "industries_name_key" ON "industries"("name");
CREATE INDEX IF NOT EXISTS "idx_industries_sort_order" ON "industries"("sort_order");

INSERT INTO "industries" ("id", "name", "sort_order", "is_active") VALUES
  ('oil-gas-energy', 'Oil & Gas / Energy', 10, true),
  ('financial-services', 'Financial Services / Banking', 20, true),
  ('fintech', 'Fintech', 30, true),
  ('telecommunications', 'Telecommunications', 40, true),
  ('information-technology', 'Information Technology / Software', 50, true),
  ('ecommerce', 'E-commerce & Digital Marketplaces', 60, true),
  ('agriculture-agribusiness', 'Agriculture & Agribusiness', 70, true),
  ('manufacturing', 'Manufacturing', 80, true),
  ('fmcg', 'FMCG / Consumer Goods', 90, true),
  ('retail', 'Retail & Trade', 100, true),
  ('real-estate-property', 'Real Estate & Property Management', 110, true),
  ('construction-infrastructure', 'Construction & Infrastructure', 120, true),
  ('mining-solid-minerals', 'Mining & Solid Minerals', 130, true),
  ('power-utilities', 'Power & Utilities', 140, true),
  ('logistics-transportation', 'Logistics & Transportation', 150, true),
  ('aviation', 'Aviation', 160, true),
  ('maritime-shipping', 'Maritime & Shipping', 170, true),
  ('healthcare-pharma', 'Healthcare & Pharmaceuticals', 180, true),
  ('education-edtech', 'Education & EdTech', 190, true),
  ('hospitality-tourism', 'Hospitality & Tourism', 200, true),
  ('media-entertainment', 'Media & Entertainment', 210, true),
  ('insurance', 'Insurance', 220, true),
  ('professional-services', 'Professional Services / Consulting', 230, true),
  ('legal-services', 'Legal Services', 240, true),
  ('automotive', 'Automotive', 250, true),
  ('public-sector', 'Public Sector / Government', 260, true),
  ('nonprofit-ngo', 'Non-profit / NGO', 270, true),
  ('other', 'Other', 999, true)
ON CONFLICT ("id") DO UPDATE SET
  "name" = EXCLUDED."name",
  "sort_order" = EXCLUDED."sort_order",
  "is_active" = EXCLUDED."is_active",
  "updated_at" = CURRENT_TIMESTAMP;

ALTER TABLE "tenants"
  ADD COLUMN IF NOT EXISTS "industry_id" VARCHAR(64);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tenants_industry_id_fkey'
  ) THEN
    ALTER TABLE "tenants"
      ADD CONSTRAINT "tenants_industry_id_fkey"
      FOREIGN KEY ("industry_id") REFERENCES "industries"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "idx_tenants_industry_id" ON "tenants"("industry_id");

-- Existing workspaces default to Real Estate & Property Management
UPDATE "tenants"
SET "industry_id" = 'real-estate-property'
WHERE "industry_id" IS NULL
  AND "deleted_at" IS NULL;
