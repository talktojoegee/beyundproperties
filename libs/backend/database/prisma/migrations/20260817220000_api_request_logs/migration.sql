-- CreateTable
CREATE TABLE "api_request_logs" (
    "id" UUID NOT NULL,
    "method" VARCHAR(12) NOT NULL,
    "path" VARCHAR(255) NOT NULL,
    "status_code" INTEGER NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "tenant_slug" VARCHAR(63),
    "user_id" UUID,
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_request_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_api_request_logs_created_at" ON "api_request_logs"("created_at");
CREATE INDEX "idx_api_request_logs_status_created" ON "api_request_logs"("status_code", "created_at");
CREATE INDEX "idx_api_request_logs_path_created" ON "api_request_logs"("path", "created_at");
