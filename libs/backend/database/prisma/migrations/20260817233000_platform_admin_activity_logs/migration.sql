-- CreateTable
CREATE TABLE "platform_admin_activity_logs" (
    "id" UUID NOT NULL,
    "admin_user_id" UUID NOT NULL,
    "actor_admin_user_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_admin_activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_platform_admin_activity_admin_created" ON "platform_admin_activity_logs"("admin_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "platform_admin_activity_logs" ADD CONSTRAINT "platform_admin_activity_logs_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_admin_activity_logs" ADD CONSTRAINT "platform_admin_activity_logs_actor_admin_user_id_fkey" FOREIGN KEY ("actor_admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
