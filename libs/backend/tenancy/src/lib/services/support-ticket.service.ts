import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ANALYTICS_EVENTS } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { PostHogService } from '@saas/analytics';
import {
  CreateSupportTicketInput,
  ListSupportTicketsInput,
  ReplySupportTicketInput,
  UpdateSupportTicketInput,
} from '@saas/validation';
import { randomBytes } from 'crypto';
import { ensurePlatformControlRbac } from './platform-rbac.bootstrap';

function paginate<T>(data: T[], total: number, page: number, limit: number) {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

function displayName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  email: string,
) {
  return [firstName, lastName].filter(Boolean).join(' ').trim() || email;
}

@Injectable()
export class SupportTicketService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly analytics: PostHogService,
  ) {}

  async onModuleInit() {
    await ensurePlatformControlRbac(this.prisma);
  }

  private makeReference() {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = randomBytes(3).toString('hex').toUpperCase();
    return `TKT-${stamp}-${suffix}`;
  }

  private toMessageDto(
    message: {
      id: string;
      body: string;
      isInternalNote: boolean;
      createdAt: Date;
      authorMembership?: {
        user: {
          email: string;
          firstName: string | null;
          lastName: string | null;
        };
      } | null;
      authorAdmin?: {
        email: string;
        firstName: string | null;
        lastName: string | null;
      } | null;
    },
    includeInternal: boolean,
  ) {
    if (message.isInternalNote && !includeInternal) {
      return null;
    }
    const authorType = message.authorAdmin
      ? 'admin'
      : message.authorMembership
        ? 'tenant'
        : 'system';
    const author = message.authorAdmin
      ? displayName(
          message.authorAdmin.firstName,
          message.authorAdmin.lastName,
          message.authorAdmin.email,
        )
      : message.authorMembership
        ? displayName(
            message.authorMembership.user.firstName,
            message.authorMembership.user.lastName,
            message.authorMembership.user.email,
          )
        : 'System';

    return {
      id: message.id,
      body: message.body,
      isInternalNote: message.isInternalNote,
      authorType,
      authorName: author,
      authorEmail:
        message.authorAdmin?.email ??
        message.authorMembership?.user.email ??
        null,
      createdAt: message.createdAt.toISOString(),
    };
  }

  private toTicketDto(
    ticket: {
      id: string;
      reference: string;
      tenantId: string;
      subject: string;
      category: string;
      priority: string;
      status: string;
      lastMessageAt: Date;
      resolvedAt: Date | null;
      closedAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
      tenant?: { id: string; name: string; slug: string } | null;
      createdBy?: {
        id: string;
        user: {
          email: string;
          firstName: string | null;
          lastName: string | null;
        };
      } | null;
      assignee?: {
        id: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
      } | null;
      messages?: Array<{
        id: string;
        body: string;
        isInternalNote: boolean;
        createdAt: Date;
        authorMembership?: {
          user: {
            email: string;
            firstName: string | null;
            lastName: string | null;
          };
        } | null;
        authorAdmin?: {
          email: string;
          firstName: string | null;
          lastName: string | null;
        } | null;
      }>;
      _count?: { messages: number };
    },
    includeInternal: boolean,
  ) {
    const messages = (ticket.messages ?? [])
      .map((message) => this.toMessageDto(message, includeInternal))
      .filter((message): message is NonNullable<typeof message> =>
        Boolean(message),
      );

    return {
      id: ticket.id,
      reference: ticket.reference,
      tenantId: ticket.tenantId,
      tenantName: ticket.tenant?.name ?? null,
      tenantSlug: ticket.tenant?.slug ?? null,
      subject: ticket.subject,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      messageCount: ticket._count?.messages ?? messages.length,
      requester: ticket.createdBy
        ? {
            membershipId: ticket.createdBy.id,
            email: ticket.createdBy.user.email,
            name: displayName(
              ticket.createdBy.user.firstName,
              ticket.createdBy.user.lastName,
              ticket.createdBy.user.email,
            ),
          }
        : null,
      assignee: ticket.assignee
        ? {
            id: ticket.assignee.id,
            email: ticket.assignee.email,
            name: displayName(
              ticket.assignee.firstName,
              ticket.assignee.lastName,
              ticket.assignee.email,
            ),
          }
        : null,
      lastMessageAt: ticket.lastMessageAt.toISOString(),
      resolvedAt: ticket.resolvedAt?.toISOString() ?? null,
      closedAt: ticket.closedAt?.toISOString() ?? null,
      createdAt: ticket.createdAt.toISOString(),
      updatedAt: ticket.updatedAt.toISOString(),
      messages,
    };
  }

  async createTenantTicket(
    tenantId: string,
    membershipId: string,
    input: CreateSupportTicketInput,
  ) {
    if (!membershipId) {
      throw new BadRequestException('Membership is required.');
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const reference = this.makeReference();
      try {
        const ticket = await this.prisma.supportTicket.create({
          data: {
            reference,
            tenantId,
            createdByMembershipId: membershipId,
            subject: input.subject,
            category: input.category,
            priority: input.priority,
            status: 'open',
            messages: {
              create: {
                body: input.body,
                authorMembershipId: membershipId,
              },
            },
          },
          include: {
            tenant: { select: { id: true, name: true, slug: true } },
            createdBy: {
              select: {
                id: true,
                user: {
                  select: { email: true, firstName: true, lastName: true },
                },
              },
            },
            assignee: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
            messages: {
              orderBy: { createdAt: 'asc' },
              include: {
                authorMembership: {
                  select: {
                    user: {
                      select: { email: true, firstName: true, lastName: true },
                    },
                  },
                },
                authorAdmin: {
                  select: {
                    email: true,
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
            _count: { select: { messages: true } },
          },
        });
        const dto = this.toTicketDto(ticket, false);
        this.analytics.capture({
          distinctId: membershipId,
          event: ANALYTICS_EVENTS.SUPPORT_TICKET_CREATED,
          tenantId,
          properties: {
            ticket_id: dto.id,
            category: input.category,
            priority: input.priority,
          },
        });
        return dto;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          continue;
        }
        throw error;
      }
    }

    throw new BadRequestException('Could not allocate a ticket reference.');
  }

  async listTenantTickets(tenantId: string, query: ListSupportTicketsInput) {
    const where: Prisma.SupportTicketWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search, mode: 'insensitive' } },
              { subject: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.supportTicket.count({ where }),
      this.prisma.supportTicket.findMany({
        where,
        orderBy: [{ lastMessageAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          createdBy: {
            select: {
              id: true,
              user: {
                select: { email: true, firstName: true, lastName: true },
              },
            },
          },
          assignee: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: { select: { messages: true } },
        },
      }),
    ]);

    return paginate(
      rows.map((row) => this.toTicketDto(row, false)),
      total,
      query.page,
      query.limit,
    );
  }

  async getTenantTicket(tenantId: string, ticketId: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, tenantId },
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        createdBy: {
          select: {
            id: true,
            user: {
              select: { email: true, firstName: true, lastName: true },
            },
          },
        },
        assignee: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            authorMembership: {
              select: {
                user: {
                  select: { email: true, firstName: true, lastName: true },
                },
              },
            },
            authorAdmin: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        _count: { select: { messages: true } },
      },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    return this.toTicketDto(ticket, false);
  }

  async replyTenantTicket(
    tenantId: string,
    membershipId: string,
    ticketId: string,
    input: ReplySupportTicketInput,
  ) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, tenantId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.status === 'closed') {
      throw new BadRequestException('This ticket is closed.');
    }
    if (input.isInternalNote) {
      throw new ForbiddenException('Tenants cannot post internal notes.');
    }

    await this.prisma.$transaction([
      this.prisma.supportTicketMessage.create({
        data: {
          ticketId,
          body: input.body,
          authorMembershipId: membershipId,
        },
      }),
      this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: {
          status: 'awaiting_support',
          lastMessageAt: new Date(),
          resolvedAt: null,
          closedAt: null,
        },
      }),
    ]);

    return this.getTenantTicket(tenantId, ticketId);
  }

  async listPlatformTickets(query: ListSupportTicketsInput) {
    const where: Prisma.SupportTicketWhereInput = {
      ...(query.tenantId ? { tenantId: query.tenantId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search, mode: 'insensitive' } },
              { subject: { contains: query.search, mode: 'insensitive' } },
              {
                tenant: {
                  OR: [
                    { name: { contains: query.search, mode: 'insensitive' } },
                    { slug: { contains: query.search, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows, openCount, awaitingCount, urgentCount] =
      await Promise.all([
        this.prisma.supportTicket.count({ where }),
        this.prisma.supportTicket.findMany({
          where,
          orderBy: [{ priority: 'desc' }, { lastMessageAt: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
          include: {
            tenant: { select: { id: true, name: true, slug: true } },
            createdBy: {
              select: {
                id: true,
                user: {
                  select: { email: true, firstName: true, lastName: true },
                },
              },
            },
            assignee: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
              },
            },
            _count: { select: { messages: true } },
          },
        }),
        this.prisma.supportTicket.count({
          where: { status: { in: ['open', 'awaiting_support'] } },
        }),
        this.prisma.supportTicket.count({
          where: { status: 'awaiting_customer' },
        }),
        this.prisma.supportTicket.count({
          where: {
            priority: 'urgent',
            status: { in: ['open', 'awaiting_support', 'awaiting_customer'] },
          },
        }),
      ]);

    return {
      ...paginate(
        rows.map((row) => this.toTicketDto(row, true)),
        total,
        query.page,
        query.limit,
      ),
      stats: {
        openQueue: openCount,
        awaitingCustomer: awaitingCount,
        urgentOpen: urgentCount,
      },
    };
  }

  async getPlatformTicket(ticketId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        createdBy: {
          select: {
            id: true,
            user: {
              select: { email: true, firstName: true, lastName: true },
            },
          },
        },
        assignee: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            authorMembership: {
              select: {
                user: {
                  select: { email: true, firstName: true, lastName: true },
                },
              },
            },
            authorAdmin: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        _count: { select: { messages: true } },
      },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    return this.toTicketDto(ticket, true);
  }

  async replyPlatformTicket(
    adminUserId: string,
    ticketId: string,
    input: ReplySupportTicketInput,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }
    if (ticket.status === 'closed' && !input.isInternalNote) {
      throw new BadRequestException('Reopen or update status before replying.');
    }

    const nextStatus = input.isInternalNote
      ? ticket.status
      : ticket.status === 'resolved' || ticket.status === 'closed'
        ? 'awaiting_customer'
        : 'awaiting_customer';

    await this.prisma.$transaction([
      this.prisma.supportTicketMessage.create({
        data: {
          ticketId,
          body: input.body,
          isInternalNote: input.isInternalNote ?? false,
          authorAdminUserId: adminUserId,
        },
      }),
      this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: {
          status: nextStatus,
          lastMessageAt: new Date(),
          assignedAdminUserId: ticket.assignedAdminUserId ?? adminUserId,
          ...(nextStatus === 'awaiting_customer'
            ? { resolvedAt: null, closedAt: null }
            : {}),
        },
      }),
    ]);

    return this.getPlatformTicket(ticketId);
  }

  async updatePlatformTicket(
    adminUserId: string,
    ticketId: string,
    input: UpdateSupportTicketInput,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }

    if (input.assignedAdminUserId) {
      const admin = await this.prisma.adminUser.findUnique({
        where: { id: input.assignedAdminUserId },
        select: { id: true },
      });
      if (!admin) {
        throw new BadRequestException('Assignee admin not found.');
      }
    }

    const now = new Date();
    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        ...(input.status ? { status: input.status } : {}),
        ...(input.priority ? { priority: input.priority } : {}),
        ...(input.category ? { category: input.category } : {}),
        ...(input.assignedAdminUserId !== undefined
          ? { assignedAdminUserId: input.assignedAdminUserId }
          : {}),
        ...(input.status === 'resolved'
          ? { resolvedAt: ticket.resolvedAt ?? now, closedAt: null }
          : {}),
        ...(input.status === 'closed'
          ? {
              closedAt: ticket.closedAt ?? now,
              resolvedAt: ticket.resolvedAt ?? now,
            }
          : {}),
        ...(input.status === 'open' ||
        input.status === 'awaiting_customer' ||
        input.status === 'awaiting_support'
          ? { resolvedAt: null, closedAt: null }
          : {}),
        ...(input.assignedAdminUserId === undefined &&
        !ticket.assignedAdminUserId
          ? { assignedAdminUserId: adminUserId }
          : {}),
      },
    });

    void updated;
    return this.getPlatformTicket(ticketId);
  }
}
