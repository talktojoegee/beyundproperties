-- Presigned S3 URLs exceed VARCHAR(500) and were failing studio job completion,
-- leaving generation jobs stuck in "completing" (UI shows endless "processing").
ALTER TABLE "creator_post_media" ALTER COLUMN "url" TYPE TEXT;
