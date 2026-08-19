-- CreateTable
CREATE TABLE "tenant_media_folders" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "parent_id" UUID,
    "name" VARCHAR(255) NOT NULL,
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "pin_hash" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenant_media_folders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_media_files" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "folder_id" UUID,
    "uploaded_by_user_id" UUID,
    "file_name" VARCHAR(255) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100),
    "file_size" INTEGER,
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "pin_hash" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenant_media_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_media_shares" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "shared_with_membership_id" UUID NOT NULL,
    "folder_id" UUID,
    "file_id" UUID,
    "permission" VARCHAR(20) NOT NULL DEFAULT 'view',
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_media_shares_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_tenant_media_folders_tenant_parent" ON "tenant_media_folders"("tenant_id", "parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tenant_media_folders_tenant_parent_name" ON "tenant_media_folders"("tenant_id", "parent_id", "name");

-- CreateIndex
CREATE INDEX "idx_tenant_media_files_tenant_folder" ON "tenant_media_files"("tenant_id", "folder_id");

-- CreateIndex
CREATE INDEX "idx_tenant_media_shares_recipient" ON "tenant_media_shares"("tenant_id", "shared_with_membership_id");

-- AddForeignKey
ALTER TABLE "tenant_media_folders" ADD CONSTRAINT "tenant_media_folders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_folders" ADD CONSTRAINT "tenant_media_folders_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "tenant_media_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_files" ADD CONSTRAINT "tenant_media_files_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_files" ADD CONSTRAINT "tenant_media_files_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "tenant_media_folders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_files" ADD CONSTRAINT "tenant_media_files_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_shares" ADD CONSTRAINT "tenant_media_shares_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_shares" ADD CONSTRAINT "tenant_media_shares_shared_with_membership_id_fkey" FOREIGN KEY ("shared_with_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_shares" ADD CONSTRAINT "tenant_media_shares_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "tenant_media_folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_shares" ADD CONSTRAINT "tenant_media_shares_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "tenant_media_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_media_shares" ADD CONSTRAINT "tenant_media_shares_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
