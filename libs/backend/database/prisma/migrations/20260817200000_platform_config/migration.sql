-- CreateTable
CREATE TABLE "platform_config" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL DEFAULT 'SaaS Properties',
    "default_currency" VARCHAR(3) NOT NULL DEFAULT 'NGN',
    "default_timezone" VARCHAR(80) NOT NULL DEFAULT 'Africa/Lagos',
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "platform_config_pkey" PRIMARY KEY ("id")
);

INSERT INTO "platform_config" ("id", "name", "default_currency", "default_timezone", "updated_at")
VALUES ('platform', 'SaaS Properties', 'NGN', 'Africa/Lagos', CURRENT_TIMESTAMP);
