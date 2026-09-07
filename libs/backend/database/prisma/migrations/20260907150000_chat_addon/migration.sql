-- CreateEnum
CREATE TYPE "ChatRoomType" AS ENUM ('dm', 'group');

-- CreateEnum
CREATE TYPE "ChatMemberRole" AS ENUM ('member', 'admin');

-- CreateTable
CREATE TABLE "chat_rooms" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "type" "ChatRoomType" NOT NULL,
    "name" VARCHAR(120),
    "dm_key" VARCHAR(80),
    "created_by_membership_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "chat_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_room_members" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "role" "ChatMemberRole" NOT NULL DEFAULT 'member',
    "last_read_at" TIMESTAMPTZ(6),
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_room_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "sender_membership_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_message_attachments" (
    "id" UUID NOT NULL,
    "message_id" UUID NOT NULL,
    "tenant_media_file_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_message_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_chat_rooms_tenant_dm_key" ON "chat_rooms"("tenant_id", "dm_key");

-- CreateIndex
CREATE INDEX "idx_chat_rooms_tenant_updated" ON "chat_rooms"("tenant_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "uq_chat_room_members_room_membership" ON "chat_room_members"("room_id", "membership_id");

-- CreateIndex
CREATE INDEX "idx_chat_room_members_membership" ON "chat_room_members"("membership_id");

-- CreateIndex
CREATE INDEX "idx_chat_messages_room_created" ON "chat_messages"("room_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_chat_message_attachments_message" ON "chat_message_attachments"("message_id");

-- AddForeignKey
ALTER TABLE "chat_rooms" ADD CONSTRAINT "chat_rooms_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_rooms" ADD CONSTRAINT "chat_rooms_created_by_membership_id_fkey" FOREIGN KEY ("created_by_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_room_members" ADD CONSTRAINT "chat_room_members_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "chat_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_room_members" ADD CONSTRAINT "chat_room_members_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "chat_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_membership_id_fkey" FOREIGN KEY ("sender_membership_id") REFERENCES "tenant_memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_message_attachments" ADD CONSTRAINT "chat_message_attachments_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_message_attachments" ADD CONSTRAINT "chat_message_attachments_tenant_media_file_id_fkey" FOREIGN KEY ("tenant_media_file_id") REFERENCES "tenant_media_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;
