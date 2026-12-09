-- Unique resident sign-in id, independent of company and email.

ALTER TABLE "residents" ADD COLUMN "portal_code" VARCHAR(16);

UPDATE "residents"
SET "portal_code" = 'TN-' || UPPER(SUBSTRING(REPLACE("id"::text, '-', '') FROM 1 FOR 6))
WHERE "portal_code" IS NULL;

ALTER TABLE "residents" ALTER COLUMN "portal_code" SET NOT NULL;

CREATE UNIQUE INDEX "residents_portal_code_key" ON "residents"("portal_code");
