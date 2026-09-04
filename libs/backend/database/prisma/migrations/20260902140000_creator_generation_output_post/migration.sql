-- AlterTable
ALTER TABLE "creator_generation_jobs" ADD COLUMN "output_post_id" UUID;

-- CreateIndex
CREATE INDEX "idx_creator_generation_jobs_output_post" ON "creator_generation_jobs"("output_post_id");

-- AddForeignKey
ALTER TABLE "creator_generation_jobs" ADD CONSTRAINT "creator_generation_jobs_output_post_id_fkey" FOREIGN KEY ("output_post_id") REFERENCES "creator_posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
