-- Rename Messaging addon → Memo and create office memo tables.

UPDATE "addons"
SET
  "slug" = 'memo',
  "name" = 'Memo',
  "description" = 'Formal internal memos, circulars, and notices with acknowledgement tracking',
  "updated_at" = NOW()
WHERE "slug" = 'messaging';

CREATE TYPE "OfficeMemoKind" AS ENUM ('memo', 'circular', 'notice', 'directive');
CREATE TYPE "OfficeMemoPriority" AS ENUM ('normal', 'urgent', 'confidential');
CREATE TYPE "OfficeMemoStatus" AS ENUM ('draft', 'published', 'archived');
CREATE TYPE "OfficeMemoAudience" AS ENUM ('all_staff', 'departments', 'members');

CREATE TABLE "office_memos" (
  "id" UUID NOT NULL,
  "tenant_id" UUID NOT NULL,
  "reference_no" VARCHAR(40) NOT NULL,
  "kind" "OfficeMemoKind" NOT NULL DEFAULT 'memo',
  "priority" "OfficeMemoPriority" NOT NULL DEFAULT 'normal',
  "status" "OfficeMemoStatus" NOT NULL DEFAULT 'draft',
  "audience" "OfficeMemoAudience" NOT NULL DEFAULT 'all_staff',
  "subject" VARCHAR(300) NOT NULL,
  "body" TEXT NOT NULL,
  "requires_acknowledgement" BOOLEAN NOT NULL DEFAULT true,
  "author_membership_id" UUID NOT NULL,
  "published_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "office_memos_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "office_memo_departments" (
  "id" UUID NOT NULL,
  "memo_id" UUID NOT NULL,
  "department_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "office_memo_departments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "office_memo_recipients" (
  "id" UUID NOT NULL,
  "memo_id" UUID NOT NULL,
  "membership_id" UUID NOT NULL,
  "read_at" TIMESTAMPTZ(6),
  "acknowledged_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "office_memo_recipients_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "uq_office_memos_tenant_reference" ON "office_memos"("tenant_id", "reference_no");
CREATE INDEX "idx_office_memos_tenant_status_published" ON "office_memos"("tenant_id", "status", "published_at");
CREATE INDEX "idx_office_memos_tenant_author" ON "office_memos"("tenant_id", "author_membership_id");
CREATE UNIQUE INDEX "uq_office_memo_departments_memo_dept" ON "office_memo_departments"("memo_id", "department_id");
CREATE INDEX "idx_office_memo_departments_dept" ON "office_memo_departments"("department_id");
CREATE UNIQUE INDEX "uq_office_memo_recipients_memo_membership" ON "office_memo_recipients"("memo_id", "membership_id");
CREATE INDEX "idx_office_memo_recipients_membership_read" ON "office_memo_recipients"("membership_id", "read_at");

ALTER TABLE "office_memos"
  ADD CONSTRAINT "office_memos_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "office_memos"
  ADD CONSTRAINT "office_memos_author_membership_id_fkey"
  FOREIGN KEY ("author_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "office_memo_departments"
  ADD CONSTRAINT "office_memo_departments_memo_id_fkey"
  FOREIGN KEY ("memo_id") REFERENCES "office_memos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "office_memo_departments"
  ADD CONSTRAINT "office_memo_departments_department_id_fkey"
  FOREIGN KEY ("department_id") REFERENCES "hr_departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "office_memo_recipients"
  ADD CONSTRAINT "office_memo_recipients_memo_id_fkey"
  FOREIGN KEY ("memo_id") REFERENCES "office_memos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "office_memo_recipients"
  ADD CONSTRAINT "office_memo_recipients_membership_id_fkey"
  FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;
