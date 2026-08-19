ALTER TABLE "owners" ADD COLUMN "contact_id" UUID;

ALTER TABLE "owners" ADD CONSTRAINT "owners_contact_id_fkey"
    FOREIGN KEY ("contact_id") REFERENCES "crm_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "idx_owners_contact" ON "owners"("contact_id");
