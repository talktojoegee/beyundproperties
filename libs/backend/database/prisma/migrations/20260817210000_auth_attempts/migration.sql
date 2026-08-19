-- CreateTable
CREATE TABLE "auth_attempts" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "success" BOOLEAN NOT NULL,
    "reason" VARCHAR(80),
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "user_id" UUID,
    "tenant_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_attempts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_auth_attempts_created_at" ON "auth_attempts"("created_at");
CREATE INDEX "idx_auth_attempts_email" ON "auth_attempts"("email");
CREATE INDEX "idx_auth_attempts_ip" ON "auth_attempts"("ip_address");
