import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ADDON_SLUGS, isReadableAddonEntitlement } from '@saas/constants';
import { ObjectStorageService, PrismaService } from '@saas/database';
import { InAppNotificationService } from '@saas/notifications';
import type {
  ChatAttachmentDto,
  ChatMemberDto,
  ChatMessageDto,
  ChatRoomDto,
  ChatUnreadSummaryDto,
} from '@saas/types';
import type {
  AddChatRoomMembersInput,
  CreateChatRoomInput,
  ListChatMessagesInput,
  SendChatMessageInput,
  UpdateChatRoomInput,
} from '@saas/validation';
import { ChatRealtimeHub } from './chat-realtime.hub';

type MembershipUser = {
  id: string;
  userId: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  };
};

type MessageRow = {
  id: string;
  roomId: string;
  body: string;
  createdAt: Date;
  senderMembershipId: string;
  sender: MembershipUser;
  attachments: Array<{
    id: string;
    tenantMediaFileId: string;
    file: {
      id: string;
      fileName: string;
      mimeType: string | null;
      fileSize: number | null;
      filePath: string;
    };
  }>;
};

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: ChatRealtimeHub,
    private readonly objectStorage: ObjectStorageService,
    private readonly notifications: InAppNotificationService,
  ) {}

  async listDirectory(tenantId: string, membershipId: string) {
    const members = await this.prisma.tenantMembership.findMany({
      where: {
        tenantId,
        status: 'active',
        deletedAt: null,
        id: { not: membershipId },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: [{ user: { firstName: 'asc' } }, { user: { email: 'asc' } }],
    });

    return members.map((row) => this.toMemberDto(row, 'member'));
  }

  async listRooms(
    tenantId: string,
    membershipId: string,
  ): Promise<ChatRoomDto[]> {
    const memberships = await this.prisma.chatRoomMember.findMany({
      where: { membershipId, room: { tenantId } },
      include: {
        room: {
          include: {
            members: {
              include: {
                membership: {
                  include: {
                    user: {
                      select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                      },
                    },
                  },
                },
              },
            },
            messages: {
              where: { deletedAt: null },
              orderBy: { createdAt: 'desc' },
              take: 1,
              include: {
                sender: {
                  include: {
                    user: {
                      select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                      },
                    },
                  },
                },
                attachments: {
                  include: {
                    file: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { room: { updatedAt: 'desc' } },
    });

    const unreadByRoom = await this.countUnreadBatch(
      membershipId,
      memberships.map((row) => ({
        roomId: row.roomId,
        lastReadAt: row.lastReadAt,
      })),
    );

    const rooms: ChatRoomDto[] = [];
    for (const row of memberships) {
      rooms.push(
        await this.toRoomDto(
          row.room,
          membershipId,
          unreadByRoom.get(row.roomId) ?? 0,
          row.room.messages[0] ?? null,
        ),
      );
    }
    return rooms;
  }

  async createRoom(
    tenantId: string,
    membershipId: string,
    input: CreateChatRoomInput,
  ): Promise<ChatRoomDto> {
    const uniqueMemberIds = [...new Set(input.memberMembershipIds)].filter(
      (id) => id !== membershipId,
    );
    if (uniqueMemberIds.length === 0) {
      throw new BadRequestException('Select at least one teammate');
    }

    await this.assertActiveMemberships(tenantId, uniqueMemberIds);

    if (input.type === 'dm') {
      const otherId = uniqueMemberIds[0]!;
      const dmKey = [membershipId, otherId].sort().join(':');
      const existing = await this.prisma.chatRoom.findFirst({
        where: { tenantId, type: 'dm', dmKey },
        include: {
          members: {
            include: {
              membership: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      firstName: true,
                      lastName: true,
                      avatarUrl: true,
                    },
                  },
                },
              },
            },
          },
          messages: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      firstName: true,
                      lastName: true,
                      avatarUrl: true,
                    },
                  },
                },
              },
              attachments: { include: { file: true } },
            },
          },
        },
      });
      if (existing) {
        const self = existing.members.find(
          (m) => m.membershipId === membershipId,
        );
        const unread = await this.countUnread(
          existing.id,
          self?.lastReadAt ?? null,
          membershipId,
        );
        return await this.toRoomDto(
          existing,
          membershipId,
          unread,
          existing.messages[0] ?? null,
        );
      }

      const room = await this.prisma.chatRoom.create({
        data: {
          tenantId,
          type: 'dm',
          dmKey,
          createdByMembershipId: membershipId,
          members: {
            create: [
              { membershipId, role: 'admin' },
              { membershipId: otherId, role: 'member' },
            ],
          },
        },
        include: {
          members: {
            include: {
              membership: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      firstName: true,
                      lastName: true,
                      avatarUrl: true,
                    },
                  },
                },
              },
            },
          },
          messages: {
            where: { deletedAt: null },
            take: 0,
            include: {
              sender: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      firstName: true,
                      lastName: true,
                      avatarUrl: true,
                    },
                  },
                },
              },
              attachments: { include: { file: true } },
            },
          },
        },
      });

      const dto = await this.toRoomDto(room, membershipId, 0, null);
      this.realtime.publish({ type: 'room.updated', tenantId, room: dto });
      return dto;
    }

    const room = await this.prisma.chatRoom.create({
      data: {
        tenantId,
        type: 'group',
        name: input.name!.trim(),
        createdByMembershipId: membershipId,
        members: {
          create: [
            { membershipId, role: 'admin' },
            ...uniqueMemberIds.map((id) => ({
              membershipId: id,
              role: 'member' as const,
            })),
          ],
        },
      },
      include: {
        members: {
          include: {
            membership: {
              include: {
                user: {
                  select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    avatarUrl: true,
                  },
                },
              },
            },
          },
        },
        messages: {
          where: { deletedAt: null },
          take: 0,
          include: {
            sender: {
              include: {
                user: {
                  select: {
                    id: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    avatarUrl: true,
                  },
                },
              },
            },
            attachments: { include: { file: true } },
          },
        },
      },
    });

    const dto = await this.toRoomDto(room, membershipId, 0, null);
    this.realtime.publish({ type: 'room.updated', tenantId, room: dto });
    return dto;
  }

  async listMessages(
    tenantId: string,
    membershipId: string,
    roomId: string,
    query: ListChatMessagesInput,
  ) {
    await this.requireRoomMember(tenantId, roomId, membershipId);

    const [messages, members] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: {
          roomId,
          deletedAt: null,
          ...(query.cursor
            ? {
                createdAt: {
                  lt: await this.cursorCreatedAt(roomId, query.cursor),
                },
              }
            : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: query.limit,
        include: {
          sender: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                  avatarUrl: true,
                },
              },
            },
          },
          attachments: { include: { file: true } },
        },
      }),
      this.prisma.chatRoomMember.findMany({
        where: { roomId },
        select: { membershipId: true, lastReadAt: true },
      }),
    ]);

    const room = await this.prisma.chatRoom.findFirst({
      where: { id: roomId, tenantId },
      select: { type: true },
    });
    const peerReadAt = this.computePeerReadAt(
      members,
      membershipId,
      room?.type ?? 'group',
    );

    const ordered = messages.reverse();
    return Promise.all(
      ordered.map((row) => this.toMessageDto(row, peerReadAt)),
    );
  }

  async sendMessage(
    tenantId: string,
    membershipId: string,
    roomId: string,
    input: SendChatMessageInput,
  ): Promise<ChatMessageDto> {
    await this.requireRoomMember(tenantId, roomId, membershipId);

    const mediaFileIds = [...new Set(input.mediaFileIds ?? [])];
    if (mediaFileIds.length > 0) {
      await this.assertMediaAddonReadable(tenantId);
      const files = await this.prisma.tenantMediaFile.findMany({
        where: { tenantId, id: { in: mediaFileIds } },
        select: { id: true },
      });
      if (files.length !== mediaFileIds.length) {
        throw new BadRequestException(
          'One or more attachments were not found in Media library',
        );
      }
    }

    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.chatMessage.create({
        data: {
          roomId,
          senderMembershipId: membershipId,
          body: input.body.trim(),
          attachments:
            mediaFileIds.length > 0
              ? {
                  create: mediaFileIds.map((tenantMediaFileId) => ({
                    tenantMediaFileId,
                  })),
                }
              : undefined,
        },
        include: {
          sender: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                  avatarUrl: true,
                },
              },
            },
          },
          attachments: { include: { file: true } },
        },
      });

      await tx.chatRoom.update({
        where: { id: roomId },
        data: { updatedAt: new Date() },
      });

      await tx.chatRoomMember.updateMany({
        where: { roomId, membershipId },
        data: { lastReadAt: new Date() },
      });

      return created;
    });

    const members = await this.prisma.chatRoomMember.findMany({
      where: { roomId },
      select: {
        membershipId: true,
        lastReadAt: true,
        membership: { select: { userId: true } },
      },
    });
    const roomMeta = await this.prisma.chatRoom.findFirst({
      where: { id: roomId, tenantId },
      select: { type: true, name: true },
    });
    const peerReadAt = this.computePeerReadAt(
      members,
      membershipId,
      roomMeta?.type ?? 'group',
    );
    const dto = await this.toMessageDto(message, peerReadAt);
    this.realtime.publish({
      type: 'message.created',
      tenantId,
      roomId,
      message: dto,
    });

    const senderName =
      [message.sender.user.firstName, message.sender.user.lastName]
        .filter(Boolean)
        .join(' ')
        .trim() || message.sender.user.email;
    const preview =
      message.body.trim() ||
      (message.attachments.length > 0 ? 'Shared a file' : 'New message');
    const recipients = members.filter((m) => m.membershipId !== membershipId);
    await this.notifications.notifyMany(
      recipients.map((recipient) => ({
        tenantId,
        userId: recipient.membership.userId,
        membershipId: recipient.membershipId,
        category: 'chat',
        type: 'chat.message',
        title: senderName,
        body: preview.slice(0, 180),
        href: `/dashboard/chat?room=${roomId}`,
        addonSlug: ADDON_SLUGS.CHAT,
        metadata: { roomId, messageId: message.id },
      })),
    );

    return dto;
  }

  async markRead(tenantId: string, membershipId: string, roomId: string) {
    await this.requireRoomMember(tenantId, roomId, membershipId);
    await this.prisma.chatRoomMember.updateMany({
      where: { roomId, membershipId },
      data: { lastReadAt: new Date() },
    });
    return { ok: true };
  }

  async addMembers(
    tenantId: string,
    membershipId: string,
    roomId: string,
    input: AddChatRoomMembersInput,
  ) {
    const membership = await this.requireRoomMember(
      tenantId,
      roomId,
      membershipId,
    );
    const room = await this.prisma.chatRoom.findFirst({
      where: { id: roomId, tenantId },
    });
    if (!room) {
      throw new NotFoundException('Chat room not found');
    }
    if (room.type !== 'group') {
      throw new BadRequestException('Only group chats support adding members');
    }
    if (membership.role !== 'admin') {
      throw new ForbiddenException('Only group admins can add members');
    }

    const uniqueIds = [...new Set(input.memberMembershipIds)];
    await this.assertActiveMemberships(tenantId, uniqueIds);

    await this.prisma.chatRoomMember.createMany({
      data: uniqueIds.map((id) => ({
        roomId,
        membershipId: id,
        role: 'member' as const,
      })),
      skipDuplicates: true,
    });

    const rooms = await this.listRooms(tenantId, membershipId);
    const updated = rooms.find((item) => item.id === roomId);
    if (updated) {
      this.realtime.publish({ type: 'room.updated', tenantId, room: updated });
    }
    return updated ?? null;
  }

  async updateRoom(
    tenantId: string,
    membershipId: string,
    roomId: string,
    input: UpdateChatRoomInput,
  ): Promise<ChatRoomDto> {
    const membership = await this.requireRoomMember(
      tenantId,
      roomId,
      membershipId,
    );
    const room = await this.prisma.chatRoom.findFirst({
      where: { id: roomId, tenantId },
    });
    if (!room) {
      throw new NotFoundException('Chat room not found');
    }
    if (room.type !== 'group') {
      throw new BadRequestException('Only group chats can be renamed');
    }
    if (membership.role !== 'admin') {
      throw new ForbiddenException('Only group admins can rename this chat');
    }

    const name = input.name.trim();
    await this.prisma.chatRoom.update({
      where: { id: roomId },
      data: { name, updatedAt: new Date() },
    });

    const rooms = await this.listRooms(tenantId, membershipId);
    const updated = rooms.find((item) => item.id === roomId);
    if (!updated) {
      throw new NotFoundException('Chat room not found');
    }
    this.realtime.publish({ type: 'room.updated', tenantId, room: updated });
    return updated;
  }

  async unreadSummary(
    tenantId: string,
    membershipId: string,
  ): Promise<ChatUnreadSummaryDto> {
    const memberships = await this.prisma.chatRoomMember.findMany({
      where: { membershipId, room: { tenantId } },
      select: { roomId: true, lastReadAt: true },
    });

    const unreadByRoom = await this.countUnreadBatch(membershipId, memberships);

    const rooms: ChatUnreadSummaryDto['rooms'] = [];
    let totalUnread = 0;
    for (const [roomId, unreadCount] of unreadByRoom) {
      if (unreadCount > 0) {
        rooms.push({ roomId, unreadCount });
        totalUnread += unreadCount;
      }
    }

    return { totalUnread, rooms };
  }

  private async cursorCreatedAt(roomId: string, cursor: string): Promise<Date> {
    const message = await this.prisma.chatMessage.findFirst({
      where: { id: cursor, roomId },
      select: { createdAt: true },
    });
    if (!message) {
      throw new BadRequestException('Invalid message cursor');
    }
    return message.createdAt;
  }

  private async countUnread(
    roomId: string,
    lastReadAt: Date | null,
    membershipId: string,
  ): Promise<number> {
    const batch = await this.countUnreadBatch(membershipId, [
      { roomId, lastReadAt },
    ]);
    return batch.get(roomId) ?? 0;
  }

  /**
   * Single-query unread counts for many rooms (avoids N+1 on room list / badge).
   */
  private async countUnreadBatch(
    membershipId: string,
    rooms: Array<{ roomId: string; lastReadAt: Date | null }>,
  ): Promise<Map<string, number>> {
    const result = new Map<string, number>();
    if (rooms.length === 0) {
      return result;
    }

    for (const room of rooms) {
      result.set(room.roomId, 0);
    }

    const roomIds = rooms.map((room) => room.roomId);
    const earliestRead = rooms.reduce<Date | null>((min, room) => {
      if (!room.lastReadAt) {
        return null;
      }
      if (min === null) {
        return room.lastReadAt;
      }
      return room.lastReadAt < min ? room.lastReadAt : min;
    }, rooms[0]?.lastReadAt ?? null);

    const neverRead = rooms.some((room) => !room.lastReadAt);
    const messages = await this.prisma.chatMessage.findMany({
      where: {
        roomId: { in: roomIds },
        deletedAt: null,
        senderMembershipId: { not: membershipId },
        ...(neverRead || !earliestRead
          ? {}
          : { createdAt: { gt: earliestRead } }),
      },
      select: { roomId: true, createdAt: true },
    });

    const lastReadByRoom = new Map(
      rooms.map((room) => [room.roomId, room.lastReadAt] as const),
    );

    for (const message of messages) {
      const lastReadAt = lastReadByRoom.get(message.roomId) ?? null;
      if (lastReadAt && message.createdAt <= lastReadAt) {
        continue;
      }
      result.set(message.roomId, (result.get(message.roomId) ?? 0) + 1);
    }

    return result;
  }

  private async requireRoomMember(
    tenantId: string,
    roomId: string,
    membershipId: string,
  ) {
    const membership = await this.prisma.chatRoomMember.findFirst({
      where: {
        roomId,
        membershipId,
        room: { tenantId },
      },
    });
    if (!membership) {
      throw new ForbiddenException('You are not a member of this chat');
    }
    return membership;
  }

  private async assertActiveMemberships(
    tenantId: string,
    membershipIds: string[],
  ) {
    const rows = await this.prisma.tenantMembership.findMany({
      where: {
        tenantId,
        id: { in: membershipIds },
        status: 'active',
        deletedAt: null,
      },
      select: { id: true },
    });
    if (rows.length !== membershipIds.length) {
      throw new BadRequestException(
        'One or more selected teammates are invalid',
      );
    }
  }

  private async assertMediaAddonReadable(tenantId: string) {
    const tenantAddon = await this.prisma.tenantAddon.findFirst({
      where: {
        tenantId,
        addon: { slug: ADDON_SLUGS.MEDIA },
      },
      include: {
        subscription: { select: { currentPeriodEnd: true } },
      },
    });

    const readable = tenantAddon
      ? isReadableAddonEntitlement({
          status: tenantAddon.status,
          trialEndsAt: tenantAddon.trialEndsAt,
          graceEndsAt: tenantAddon.graceEndsAt,
          currentPeriodEnd: tenantAddon.subscription?.currentPeriodEnd ?? null,
        })
      : false;

    if (!readable) {
      throw new BadRequestException(
        'Chat requires the Media addon for file sharing. Activate or subscribe to Media first.',
      );
    }
  }

  private computePeerReadAt(
    members: Array<{ membershipId: string; lastReadAt: Date | null }>,
    viewerMembershipId: string,
    roomType: string,
  ): Date | null {
    const others = members.filter(
      (member) => member.membershipId !== viewerMembershipId,
    );
    if (others.length === 0) return null;

    if (roomType === 'dm') {
      return others[0]?.lastReadAt ?? null;
    }

    // Group: treated as read only when every other member has a cursor.
    if (others.some((member) => !member.lastReadAt)) {
      return null;
    }
    return new Date(
      Math.min(...others.map((member) => member.lastReadAt!.getTime())),
    );
  }

  private async toAttachmentDto(
    row: MessageRow['attachments'][number],
  ): Promise<ChatAttachmentDto> {
    const url = await this.objectStorage.resolveAccessibleUrl(
      row.file.filePath,
      'uploads/media',
    );
    return {
      id: row.id,
      mediaFileId: row.tenantMediaFileId,
      fileName: row.file.fileName,
      mimeType: row.file.mimeType,
      fileSize: row.file.fileSize,
      url,
    };
  }

  private async toMessageDto(
    row: MessageRow,
    peerReadAt: Date | null = null,
  ): Promise<ChatMessageDto> {
    const attachments = await Promise.all(
      row.attachments.map((item) => this.toAttachmentDto(item)),
    );
    return {
      id: row.id,
      roomId: row.roomId,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      sender: this.toMemberDto(
        {
          id: row.sender.id,
          userId: row.sender.userId,
          user: row.sender.user,
        },
        'member',
      ),
      attachments,
      readByPeers: Boolean(
        peerReadAt && peerReadAt.getTime() >= row.createdAt.getTime(),
      ),
    };
  }

  private toMemberDto(
    membership: MembershipUser & { role?: string },
    role: 'member' | 'admin' = 'member',
  ): ChatMemberDto {
    return {
      membershipId: membership.id,
      userId: membership.userId,
      firstName: membership.user.firstName,
      lastName: membership.user.lastName,
      email: membership.user.email,
      avatarUrl: membership.user.avatarUrl,
      role: (membership.role as 'member' | 'admin' | undefined) ?? role,
    };
  }

  private async toRoomDto(
    room: {
      id: string;
      type: string;
      name: string | null;
      updatedAt: Date;
      members: Array<{
        role: string;
        membershipId?: string;
        lastReadAt?: Date | null;
        membership: MembershipUser;
      }>;
    },
    viewerMembershipId: string,
    unreadCount: number,
    lastMessage: MessageRow | null,
  ): Promise<ChatRoomDto> {
    const members = room.members.map((item) =>
      this.toMemberDto(
        {
          id: item.membership.id,
          userId: item.membership.userId,
          user: item.membership.user,
          role: item.role,
        },
        item.role as 'member' | 'admin',
      ),
    );

    let title = room.name?.trim() || 'Chat';
    if (room.type === 'dm') {
      const other = members.find((m) => m.membershipId !== viewerMembershipId);
      title = other
        ? [other.firstName, other.lastName].filter(Boolean).join(' ') ||
          other.email
        : 'Direct message';
    }

    const peerReadAt = this.computePeerReadAt(
      room.members.map((item) => ({
        membershipId: item.membershipId ?? item.membership.id,
        lastReadAt: item.lastReadAt ?? null,
      })),
      viewerMembershipId,
      room.type,
    );

    return {
      id: room.id,
      type: room.type as 'dm' | 'group',
      name: room.name,
      title,
      updatedAt: room.updatedAt.toISOString(),
      unreadCount,
      peerReadAt: peerReadAt?.toISOString() ?? null,
      members,
      lastMessage: lastMessage
        ? await this.toMessageDto(lastMessage, peerReadAt)
        : null,
    };
  }
}
