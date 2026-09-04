-- CreateTable
CREATE TABLE "platform_env_variables" (
    "key" VARCHAR(120) NOT NULL,
    "section" VARCHAR(60) NOT NULL,
    "value" TEXT,
    "is_secret" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_env_variables_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "idx_platform_env_variables_section" ON "platform_env_variables"("section");
