-- CreateEnum
CREATE TYPE "AddonVisibility" AS ENUM ('public', 'private', 'beta');

-- CreateEnum
CREATE TYPE "TenantAddonStatus" AS ENUM ('trial', 'active', 'grace', 'readonly', 'suspended', 'cancelled');

-- CreateTable
CREATE TABLE "addons" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(63) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "version" VARCHAR(32) NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "visibility" "AddonVisibility" NOT NULL DEFAULT 'public',
    "config_schema" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "is_core" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "addons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "addon_dependencies" (
    "addon_id" UUID NOT NULL,
    "depends_on_id" UUID NOT NULL,

    CONSTRAINT "addon_dependencies_pkey" PRIMARY KEY ("addon_id","depends_on_id")
);

-- CreateTable
CREATE TABLE "tenant_addons" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "addon_id" UUID NOT NULL,
    "status" "TenantAddonStatus" NOT NULL DEFAULT 'trial',
    "config" JSONB NOT NULL DEFAULT '{}',
    "trial_ends_at" TIMESTAMPTZ(6),
    "grace_ends_at" TIMESTAMPTZ(6),
    "installed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activated_at" TIMESTAMPTZ(6),
    "deactivated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenant_addons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "addons_slug_key" ON "addons"("slug");

-- CreateIndex
CREATE INDEX "idx_tenant_addons_tenant" ON "tenant_addons"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_addons_tenant_id_addon_id_key" ON "tenant_addons"("tenant_id", "addon_id");

-- AddForeignKey
ALTER TABLE "addon_dependencies" ADD CONSTRAINT "addon_dependencies_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addon_dependencies" ADD CONSTRAINT "addon_dependencies_depends_on_id_fkey" FOREIGN KEY ("depends_on_id") REFERENCES "addons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_addons" ADD CONSTRAINT "tenant_addons_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_addons" ADD CONSTRAINT "tenant_addons_addon_id_fkey" FOREIGN KEY ("addon_id") REFERENCES "addons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
