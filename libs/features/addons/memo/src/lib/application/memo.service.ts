import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ADDON_SLUGS } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { InAppNotificationService } from '@saas/notifications';
import type {
  OfficeMemoDetailDto,
  OfficeMemoDirectoryDto,
  OfficeMemoFolderCountsDto,
  OfficeMemoListItemDto,
  OfficeMemoPersonDto,
} from '@saas/types';
import type {
  CreateOfficeMemoInput,
  ListOfficeMemosInput,
  UpdateOfficeMemoInput,
} from '@saas/validation';

const KIND_PREFIX: Record<CreateOfficeMemoInput['kind'], string> = {
  memo: 'MEMO',
  circular: 'CIR',
  notice: 'NTE',
  directive: 'DIR',
};

const userSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
} as const;

type MembershipWithUser = {
  id: string;
  userId: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
};

@Injectable()
export class MemoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: InAppNotificationService,
  ) {}

  async getDirectory(tenantId: string): Promise<OfficeMemoDirectoryDto> {
    const [members, departments] = await Promise.all([
      this.prisma.tenantMembership.findMany({
        where: { tenantId, status: 'active', deletedAt: null },
        include: { user: { select: userSelect } },
        orderBy: [{ user: { firstName: 'asc' } }, { user: { email: 'asc' } }],
      }),
      this.prisma.hrDepartment.findMany({
        where: { tenantId, isActive: true, deletedAt: null },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      members: members.map((row) => this.toPerson(row)),
      departments,
    };
  }

  async folderCounts(
    tenantId: string,
    membershipId: string,
  ): Promise<OfficeMemoFolderCountsDto> {
    const [inbox, inboxUnread, sent, drafts] = await Promise.all([
      this.prisma.officeMemoRecipient.count({
        where: {
          membershipId,
          memo: { tenantId, status: 'published' },
        },
      }),
      this.prisma.officeMemoRecipient.count({
        where: {
          membershipId,
          readAt: null,
          memo: { tenantId, status: 'published' },
        },
      }),
      this.prisma.officeMemo.count({
        where: {
          tenantId,
          authorMembershipId: membershipId,
          status: { in: ['published', 'archived'] },
        },
      }),
      this.prisma.officeMemo.count({
        where: {
          tenantId,
          authorMembershipId: membershipId,
          status: 'draft',
        },
      }),
    ]);

    return { inbox, inboxUnread, sent, drafts };
  }

  async list(
    tenantId: string,
    membershipId: string,
    input: ListOfficeMemosInput,
  ): Promise<OfficeMemoListItemDto[]> {
    const q = input.q?.trim();
    const searchFilter: Prisma.OfficeMemoWhereInput = q
      ? {
          OR: [
            { subject: { contains: q, mode: 'insensitive' } },
            { referenceNo: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    if (input.folder === 'inbox') {
      const rows = await this.prisma.officeMemoRecipient.findMany({
        where: {
          membershipId,
          memo: { tenantId, status: 'published', ...searchFilter },
        },
        include: {
          memo: {
            include: {
              author: { include: { user: { select: userSelect } } },
              _count: {
                select: {
                  recipients: true,
                },
              },
            },
          },
        },
        orderBy: { memo: { publishedAt: 'desc' } },
        take: 100,
      });

      return Promise.all(
        rows.map(async (row) => {
          const acknowledgedCount = await this.prisma.officeMemoRecipient.count(
            {
              where: { memoId: row.memoId, acknowledgedAt: { not: null } },
            },
          );
          return this.toListItem(row.memo, {
            unread: !row.readAt,
            acknowledged: Boolean(row.acknowledgedAt),
            recipientCount: row.memo._count.recipients,
            acknowledgedCount,
          });
        }),
      );
    }

    const where: Prisma.OfficeMemoWhereInput = {
      tenantId,
      authorMembershipId: membershipId,
      ...(input.folder === 'drafts'
        ? { status: 'draft' }
        : { status: { in: ['published', 'archived'] } }),
      ...searchFilter,
    };

    const rows = await this.prisma.officeMemo.findMany({
      where,
      include: {
        author: { include: { user: { select: userSelect } } },
        _count: { select: { recipients: true } },
      },
      orderBy: [{ updatedAt: 'desc' }],
      take: 100,
    });

    return Promise.all(
      rows.map(async (row) => {
        const acknowledgedCount = await this.prisma.officeMemoRecipient.count({
          where: { memoId: row.id, acknowledgedAt: { not: null } },
        });
        return this.toListItem(row, {
          unread: false,
          acknowledged: false,
          recipientCount: row._count.recipients,
          acknowledgedCount,
        });
      }),
    );
  }

  async getOne(
    tenantId: string,
    membershipId: string,
    memoId: string,
  ): Promise<OfficeMemoDetailDto> {
    const memo = await this.prisma.officeMemo.findFirst({
      where: { id: memoId, tenantId },
      include: {
        author: { include: { user: { select: userSelect } } },
        departments: {
          include: { department: { select: { id: true, name: true } } },
        },
        recipients: {
          where: { membershipId },
          take: 1,
        },
        _count: { select: { recipients: true } },
      },
    });

    if (!memo) {
      throw new NotFoundException('Memo not found');
    }

    const isAuthor = memo.authorMembershipId === membershipId;
    const myRecipient = memo.recipients[0] ?? null;

    if (memo.status === 'draft' && !isAuthor) {
      throw new ForbiddenException(
        'Draft memos are only visible to the author',
      );
    }

    if (memo.status === 'published' && !isAuthor && !myRecipient) {
      throw new ForbiddenException(
        'You are not on this memo distribution list',
      );
    }

    if (myRecipient && !myRecipient.readAt) {
      await this.prisma.officeMemoRecipient.update({
        where: { id: myRecipient.id },
        data: { readAt: new Date() },
      });
      myRecipient.readAt = new Date();
    }

    const acknowledgedCount = await this.prisma.officeMemoRecipient.count({
      where: { memoId: memo.id, acknowledgedAt: { not: null } },
    });

    return {
      ...this.toListItem(memo, {
        unread: Boolean(myRecipient && !myRecipient.readAt),
        acknowledged: Boolean(myRecipient?.acknowledgedAt),
        recipientCount: memo._count.recipients,
        acknowledgedCount,
      }),
      body: memo.body,
      departments: memo.departments.map((row) => row.department),
      myReadAt: myRecipient?.readAt?.toISOString() ?? null,
      myAcknowledgedAt: myRecipient?.acknowledgedAt?.toISOString() ?? null,
      canAcknowledge: Boolean(
        myRecipient &&
          memo.requiresAcknowledgement &&
          memo.status === 'published' &&
          !myRecipient.acknowledgedAt,
      ),
      canEdit: isAuthor && memo.status === 'draft',
      canArchive: isAuthor && memo.status === 'published',
    };
  }

  async create(
    tenantId: string,
    membershipId: string,
    input: CreateOfficeMemoInput,
  ): Promise<OfficeMemoDetailDto> {
    const referenceNo = await this.nextReferenceNo(tenantId, input.kind);
    const memo = await this.prisma.officeMemo.create({
      data: {
        tenantId,
        referenceNo,
        kind: input.kind,
        priority: input.priority,
        audience: input.audience,
        subject: input.subject,
        body: input.body,
        requiresAcknowledgement: input.requiresAcknowledgement,
        authorMembershipId: membershipId,
        status: 'draft',
        departments:
          input.audience === 'departments'
            ? {
                create: input.departmentIds.map((departmentId) => ({
                  departmentId,
                })),
              }
            : undefined,
      },
    });

    if (input.audience === 'members') {
      await this.syncDraftMemberRecipients(
        tenantId,
        membershipId,
        memo.id,
        input.memberMembershipIds,
      );
    }

    if (input.publish) {
      await this.publish(tenantId, membershipId, memo.id);
    }

    return this.getOne(tenantId, membershipId, memo.id);
  }

  async update(
    tenantId: string,
    membershipId: string,
    memoId: string,
    input: UpdateOfficeMemoInput,
  ): Promise<OfficeMemoDetailDto> {
    const existing = await this.requireAuthorDraft(
      tenantId,
      membershipId,
      memoId,
    );

    const audience = input.audience ?? existing.audience;
    const departmentIds = input.departmentIds;
    const memberIds = input.memberMembershipIds;

    if (
      audience === 'departments' &&
      departmentIds &&
      departmentIds.length === 0
    ) {
      throw new BadRequestException('Select at least one department');
    }
    if (audience === 'members' && memberIds && memberIds.length === 0) {
      throw new BadRequestException('Select at least one recipient');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.officeMemo.update({
        where: { id: memoId },
        data: {
          kind: input.kind,
          priority: input.priority,
          audience: input.audience,
          subject: input.subject,
          body: input.body,
          requiresAcknowledgement: input.requiresAcknowledgement,
        },
      });

      if (departmentIds) {
        await tx.officeMemoDepartment.deleteMany({ where: { memoId } });
        if (audience === 'departments' && departmentIds.length > 0) {
          await tx.officeMemoDepartment.createMany({
            data: departmentIds.map((departmentId) => ({
              memoId,
              departmentId,
            })),
          });
        }
      }
    });

    if (
      memberIds ||
      input.audience === 'members' ||
      input.audience === 'all_staff' ||
      input.audience === 'departments'
    ) {
      if (audience === 'members') {
        await this.syncDraftMemberRecipients(
          tenantId,
          membershipId,
          memoId,
          memberIds ?? [],
        );
      } else if (input.audience && input.audience !== 'members') {
        await this.prisma.officeMemoRecipient.deleteMany({ where: { memoId } });
      }
    }

    if (input.publish) {
      await this.publish(tenantId, membershipId, memoId);
    }

    return this.getOne(tenantId, membershipId, memoId);
  }

  async publish(
    tenantId: string,
    membershipId: string,
    memoId: string,
  ): Promise<OfficeMemoDetailDto> {
    const memo = await this.requireAuthorDraft(tenantId, membershipId, memoId);
    const departmentIds = (
      await this.prisma.officeMemoDepartment.findMany({
        where: { memoId },
        select: { departmentId: true },
      })
    ).map((row) => row.departmentId);

    const draftMemberIds =
      memo.audience === 'members'
        ? (
            await this.prisma.officeMemoRecipient.findMany({
              where: { memoId },
              select: { membershipId: true },
            })
          ).map((row) => row.membershipId)
        : [];

    const recipients = await this.resolveRecipients(
      tenantId,
      membershipId,
      memo.audience,
      departmentIds,
      draftMemberIds,
    );

    if (recipients.length === 0) {
      throw new BadRequestException(
        'No recipients found for this distribution. Check departments or staff list.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.officeMemoRecipient.deleteMany({ where: { memoId } });
      await tx.officeMemoRecipient.createMany({
        data: recipients.map((row) => ({
          memoId,
          membershipId: row.id,
        })),
      });
      await tx.officeMemo.update({
        where: { id: memoId },
        data: {
          status: 'published',
          publishedAt: new Date(),
        },
      });
    });

    const authorUser = await this.prisma.tenantMembership.findUnique({
      where: { id: membershipId },
      include: { user: { select: userSelect } },
    });
    const authorName = authorUser
      ? this.displayName(authorUser.user)
      : 'Management';

    void this.notifications.notifyMany(
      recipients.map((row) => ({
        tenantId,
        userId: row.userId,
        membershipId: row.id,
        category: 'memo',
        type: 'memo.published',
        title: `${KIND_PREFIX[memo.kind]} · ${memo.subject}`,
        body: `${memo.referenceNo} from ${authorName}`,
        href: `/dashboard/memo?id=${memoId}`,
        addonSlug: ADDON_SLUGS.MEMO,
        metadata: { memoId, referenceNo: memo.referenceNo },
      })),
    );

    return this.getOne(tenantId, membershipId, memoId);
  }

  async acknowledge(
    tenantId: string,
    membershipId: string,
    memoId: string,
  ): Promise<OfficeMemoDetailDto> {
    const recipient = await this.prisma.officeMemoRecipient.findFirst({
      where: {
        membershipId,
        memoId,
        memo: { tenantId, status: 'published', requiresAcknowledgement: true },
      },
    });

    if (!recipient) {
      throw new NotFoundException('Memo not found on your distribution list');
    }

    await this.prisma.officeMemoRecipient.update({
      where: { id: recipient.id },
      data: {
        acknowledgedAt: new Date(),
        readAt: recipient.readAt ?? new Date(),
      },
    });

    return this.getOne(tenantId, membershipId, memoId);
  }

  async archive(
    tenantId: string,
    membershipId: string,
    memoId: string,
  ): Promise<OfficeMemoDetailDto> {
    const memo = await this.prisma.officeMemo.findFirst({
      where: {
        id: memoId,
        tenantId,
        authorMembershipId: membershipId,
        status: 'published',
      },
    });
    if (!memo) {
      throw new NotFoundException('Published memo not found');
    }

    await this.prisma.officeMemo.update({
      where: { id: memoId },
      data: { status: 'archived' },
    });

    return this.getOne(tenantId, membershipId, memoId);
  }

  private async syncDraftMemberRecipients(
    tenantId: string,
    authorMembershipId: string,
    memoId: string,
    memberMembershipIds: string[],
  ) {
    const recipients = await this.resolveRecipients(
      tenantId,
      authorMembershipId,
      'members',
      [],
      memberMembershipIds,
    );
    await this.prisma.officeMemoRecipient.deleteMany({ where: { memoId } });
    if (recipients.length === 0) return;
    await this.prisma.officeMemoRecipient.createMany({
      data: recipients.map((row) => ({
        memoId,
        membershipId: row.id,
      })),
    });
  }

  private async requireAuthorDraft(
    tenantId: string,
    membershipId: string,
    memoId: string,
  ) {
    const memo = await this.prisma.officeMemo.findFirst({
      where: { id: memoId, tenantId },
    });
    if (!memo) {
      throw new NotFoundException('Memo not found');
    }
    if (memo.authorMembershipId !== membershipId) {
      throw new ForbiddenException('Only the author can edit this memo');
    }
    if (memo.status !== 'draft') {
      throw new BadRequestException('Only draft memos can be edited');
    }
    return memo;
  }

  private async resolveRecipients(
    tenantId: string,
    authorMembershipId: string,
    audience: CreateOfficeMemoInput['audience'],
    departmentIds: string[],
    memberMembershipIds: string[],
  ): Promise<Array<{ id: string; userId: string }>> {
    if (audience === 'all_staff') {
      return this.prisma.tenantMembership.findMany({
        where: {
          tenantId,
          status: 'active',
          deletedAt: null,
          id: { not: authorMembershipId },
        },
        select: { id: true, userId: true },
      });
    }

    if (audience === 'departments') {
      if (departmentIds.length === 0) {
        throw new BadRequestException('Select at least one department');
      }
      const employees = await this.prisma.hrEmployee.findMany({
        where: {
          tenantId,
          departmentId: { in: departmentIds },
          status: 'active',
          deletedAt: null,
          userId: { not: null },
        },
        select: { userId: true },
      });
      const userIds = [
        ...new Set(
          employees
            .map((row) => row.userId)
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      if (userIds.length === 0) {
        return [];
      }
      return this.prisma.tenantMembership.findMany({
        where: {
          tenantId,
          status: 'active',
          deletedAt: null,
          userId: { in: userIds },
          id: { not: authorMembershipId },
        },
        select: { id: true, userId: true },
      });
    }

    if (memberMembershipIds.length === 0) {
      throw new BadRequestException('Select at least one recipient');
    }

    return this.prisma.tenantMembership.findMany({
      where: {
        tenantId,
        status: 'active',
        deletedAt: null,
        id: {
          in: memberMembershipIds.filter((id) => id !== authorMembershipId),
        },
      },
      select: { id: true, userId: true },
    });
  }

  private async nextReferenceNo(
    tenantId: string,
    kind: CreateOfficeMemoInput['kind'],
  ): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `${KIND_PREFIX[kind]}/${year}/`;
    const latest = await this.prisma.officeMemo.findFirst({
      where: {
        tenantId,
        referenceNo: { startsWith: prefix },
      },
      orderBy: { referenceNo: 'desc' },
      select: { referenceNo: true },
    });

    let next = 1;
    if (latest?.referenceNo) {
      const tail = latest.referenceNo.slice(prefix.length);
      const parsed = Number.parseInt(tail, 10);
      if (Number.isFinite(parsed)) next = parsed + 1;
    }

    return `${prefix}${String(next).padStart(4, '0')}`;
  }

  private toPerson(row: MembershipWithUser): OfficeMemoPersonDto {
    return {
      membershipId: row.id,
      userId: row.userId,
      email: row.user.email,
      firstName: row.user.firstName,
      lastName: row.user.lastName,
      displayName: this.displayName(row.user),
    };
  }

  private displayName(user: {
    email: string;
    firstName: string | null;
    lastName: string | null;
  }) {
    const name = [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    return name || user.email;
  }

  private toListItem(
    memo: {
      id: string;
      referenceNo: string;
      kind: OfficeMemoListItemDto['kind'];
      priority: OfficeMemoListItemDto['priority'];
      status: OfficeMemoListItemDto['status'];
      audience: OfficeMemoListItemDto['audience'];
      subject: string;
      requiresAcknowledgement: boolean;
      publishedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
      author: MembershipWithUser;
    },
    extras: {
      unread: boolean;
      acknowledged: boolean;
      recipientCount: number;
      acknowledgedCount: number;
    },
  ): OfficeMemoListItemDto {
    return {
      id: memo.id,
      referenceNo: memo.referenceNo,
      kind: memo.kind,
      priority: memo.priority,
      status: memo.status,
      audience: memo.audience,
      subject: memo.subject,
      requiresAcknowledgement: memo.requiresAcknowledgement,
      publishedAt: memo.publishedAt?.toISOString() ?? null,
      createdAt: memo.createdAt.toISOString(),
      updatedAt: memo.updatedAt.toISOString(),
      author: this.toPerson(memo.author),
      unread: extras.unread,
      acknowledged: extras.acknowledged,
      recipientCount: extras.recipientCount,
      acknowledgedCount: extras.acknowledgedCount,
    };
  }
}
