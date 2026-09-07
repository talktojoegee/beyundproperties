import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordService } from '@saas/auth/password';
import { SYSTEM_ROLES } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import {
  ChangePlatformAdminPasswordInput,
  CreatePlatformAdminInput,
  ListPlatformAdminActivityQuery,
  ListPlatformAdminsQuery,
  UpdatePlatformAdminInput,
} from '@saas/validation';
import { ensurePlatformControlRbac } from './platform-rbac.bootstrap';
import { PlatformAdminActivityService } from './platform-admin-activity.service';
import { maskAdminIp, parseAdminDevice } from './platform-admin-activity.util';

const ASSIGNABLE_ROLE_SLUGS = [
  SYSTEM_ROLES.PLATFORM_ADMIN,
  SYSTEM_ROLES.PLATFORM_OPERATOR,
];

function displayName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  email: string,
) {
  const name = [firstName, lastName].filter(Boolean).join(' ').trim();
  return name || email;
}

@Injectable()
export class PlatformAdminsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly password: PasswordService,
    private readonly activity: PlatformAdminActivityService,
  ) {}

  async onModuleInit() {
    await ensurePlatformControlRbac(this.prisma);
  }

  async listRoles() {
    const roles = await this.prisma.role.findMany({
      where: {
        tenantId: null,
        isSystem: true,
        deletedAt: null,
        slug: { in: [...ASSIGNABLE_ROLE_SLUGS] },
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
      },
    });
    return { data: roles };
  }

  async list(query: ListPlatformAdminsQuery) {
    const search = query.search?.trim();
    const where: Prisma.AdminUserWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const total = await this.prisma.adminUser.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / query.limit) || 1);
    const page = Math.min(query.page, totalPages);

    const [rows, active, suspended] = await Promise.all([
      this.prisma.adminUser.findMany({
        where,
        orderBy: [{ lastLoginAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * query.limit,
        take: query.limit,
        include: {
          roles: {
            include: {
              role: { select: { id: true, name: true, slug: true } },
            },
          },
          _count: { select: { sessions: true } },
        },
      }),
      this.prisma.adminUser.count({ where: { status: 'active' } }),
      this.prisma.adminUser.count({ where: { status: 'suspended' } }),
    ]);

    return {
      data: rows.map((row) => this.toRow(row)),
      meta: { page, limit: query.limit, total, totalPages },
      counters: {
        total: active + suspended,
        active,
        suspended,
      },
    };
  }

  async getDetail(id: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id },
      include: {
        roles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                slug: true,
                description: true,
              },
            },
          },
        },
        _count: { select: { sessions: true, activityLogs: true } },
      },
    });
    if (!admin) {
      throw new NotFoundException('Admin account not found');
    }

    const [sessions, recentActivity, activityMix] = await Promise.all([
      this.prisma.adminSession.findMany({
        where: { adminUserId: id },
        orderBy: { lastActiveAt: 'desc' },
        take: 15,
        select: {
          id: true,
          ipAddress: true,
          userAgent: true,
          createdAt: true,
          lastActiveAt: true,
        },
      }),
      this.prisma.platformAdminActivityLog.findMany({
        where: { adminUserId: id },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          actor: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
        },
      }),
      this.prisma.platformAdminActivityLog.groupBy({
        by: ['action'],
        where: { adminUserId: id },
        _count: { _all: true },
      }),
    ]);

    const profile = this.toRow(admin);
    return {
      ...profile,
      roleDescriptions: admin.roles
        .map((item) => item.role.description)
        .filter(Boolean),
      stats: {
        sessionCount: admin._count.sessions,
        activityCount: admin._count.activityLogs,
        activityMix: Object.fromEntries(
          activityMix.map((row) => [row.action, row._count._all]),
        ),
      },
      sessions: sessions.map((row) => ({
        id: row.id,
        device: parseAdminDevice(row.userAgent),
        ipAddress: maskAdminIp(row.ipAddress),
        createdAt: row.createdAt.toISOString(),
        lastActiveAt: row.lastActiveAt.toISOString(),
      })),
      recentActivity: recentActivity.map((row) => this.toActivityRow(row)),
    };
  }

  async listActivity(adminId: string, query: ListPlatformAdminActivityQuery) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
      select: { id: true },
    });
    if (!admin) {
      throw new NotFoundException('Admin account not found');
    }

    const where: Prisma.PlatformAdminActivityLogWhereInput = {
      adminUserId: adminId,
      ...(query.action ? { action: query.action } : {}),
    };
    const total = await this.prisma.platformAdminActivityLog.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / query.limit) || 1);
    const page = Math.min(query.page, totalPages);

    const rows = await this.prisma.platformAdminActivityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * query.limit,
      take: query.limit,
      include: {
        actor: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    return {
      data: rows.map((row) => this.toActivityRow(row)),
      meta: { page, limit: query.limit, total, totalPages },
    };
  }

  async changePassword(
    id: string,
    input: ChangePlatformAdminPasswordInput,
    actorId: string,
    ipAddress?: string | null,
  ) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin) {
      throw new NotFoundException('Admin account not found');
    }

    const isSelf = id === actorId;
    if (isSelf) {
      if (!input.currentPassword) {
        throw new BadRequestException('Current password is required');
      }
      const ok = await this.password.compare(
        input.currentPassword,
        admin.passwordHash,
      );
      if (!ok) {
        throw new UnauthorizedException('Current password is incorrect');
      }
    } else {
      await this.assertActorCanWrite(actorId);
    }

    const passwordHash = await this.password.hash(input.newPassword);
    await this.prisma.adminUser.update({
      where: { id },
      data: { passwordHash },
    });

    if (input.revokeOtherSessions) {
      await this.prisma.adminSession.deleteMany({
        where: { adminUserId: id },
      });
      this.activity.record({
        adminUserId: id,
        actorAdminUserId: actorId,
        action: 'sessions_revoked',
        summary: isSelf
          ? 'Signed out other devices after password change'
          : 'All sessions revoked after password reset',
        ipAddress,
      });
    }

    this.activity.record({
      adminUserId: id,
      actorAdminUserId: actorId,
      action: 'password_changed',
      summary: isSelf
        ? 'Password changed'
        : 'Password reset by another operator',
      ipAddress,
    });

    return { ok: true as const };
  }

  async revokeSessions(id: string, actorId: string, ipAddress?: string | null) {
    await this.assertActorCanWrite(actorId);
    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin) {
      throw new NotFoundException('Admin account not found');
    }

    const result = await this.prisma.adminSession.deleteMany({
      where: { adminUserId: id },
    });

    this.activity.record({
      adminUserId: id,
      actorAdminUserId: actorId,
      action: 'sessions_revoked',
      summary: `Revoked ${result.count} active session${result.count === 1 ? '' : 's'}`,
      metadata: { count: result.count },
      ipAddress,
    });

    return { revoked: result.count };
  }

  async getById(id: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id },
      include: {
        roles: {
          include: {
            role: { select: { id: true, name: true, slug: true } },
          },
        },
        _count: { select: { sessions: true } },
      },
    });
    if (!admin) {
      throw new NotFoundException('Admin account not found');
    }
    return this.toRow(admin);
  }

  async create(input: CreatePlatformAdminInput, actorId: string) {
    await this.assertActorCanWrite(actorId);
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.adminUser.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('An admin with this email already exists');
    }

    const roleIds = await this.resolveAssignableRoleIds(input.roleIds);
    const passwordHash = await this.password.hash(input.password);

    const admin = await this.prisma.adminUser.create({
      data: {
        email,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        passwordHash,
        status: input.status,
        roles: {
          create: roleIds.map((roleId) => ({ roleId })),
        },
      },
      include: {
        roles: {
          include: {
            role: { select: { id: true, name: true, slug: true } },
          },
        },
        _count: { select: { sessions: true } },
      },
    });

    this.activity.record({
      adminUserId: admin.id,
      actorAdminUserId: actorId,
      action: 'account_created',
      summary: `Account created for ${email}`,
      metadata: { status: input.status },
    });

    return this.toRow(admin);
  }

  async update(id: string, input: UpdatePlatformAdminInput, actorId: string) {
    const isSelf = id === actorId;
    if (!isSelf) {
      await this.assertActorCanWrite(actorId);
    } else if (input.status || input.roleIds?.length || input.password) {
      throw new ForbiddenException(
        'You can only update your name on your own profile',
      );
    }

    const admin = await this.prisma.adminUser.findUnique({
      where: { id },
      include: {
        roles: { include: { role: { select: { slug: true } } } },
      },
    });
    if (!admin) {
      throw new NotFoundException('Admin account not found');
    }

    if (id === actorId && input.status && input.status !== 'active') {
      throw new ForbiddenException('You cannot suspend your own account');
    }

    const nextRoleIds = input.roleIds
      ? await this.resolveAssignableRoleIds(input.roleIds)
      : null;

    if (input.status === 'suspended' || nextRoleIds) {
      await this.assertNotLastPlatformAdmin(id, {
        nextStatus: input.status ?? admin.status,
        nextRoleIds,
      });
    }

    const passwordHash = input.password
      ? await this.password.hash(input.password)
      : undefined;

    if (nextRoleIds) {
      await this.prisma.adminUserRole.deleteMany({
        where: { adminUserId: id },
      });
      await this.prisma.adminUserRole.createMany({
        data: nextRoleIds.map((roleId) => ({ adminUserId: id, roleId })),
      });
    }

    if (input.status === 'suspended') {
      await this.prisma.adminSession.deleteMany({ where: { adminUserId: id } });
      this.activity.record({
        adminUserId: id,
        actorAdminUserId: actorId,
        action: 'sessions_revoked',
        summary: 'Sessions cleared on suspension',
      });
    }

    const updated = await this.prisma.adminUser.update({
      where: { id },
      data: {
        ...(input.firstName ? { firstName: input.firstName.trim() } : {}),
        ...(input.lastName ? { lastName: input.lastName.trim() } : {}),
        ...(input.status ? { status: input.status } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
      include: {
        roles: {
          include: {
            role: { select: { id: true, name: true, slug: true } },
          },
        },
        _count: { select: { sessions: true } },
      },
    });

    if (input.firstName || input.lastName) {
      this.activity.record({
        adminUserId: id,
        actorAdminUserId: actorId,
        action: 'profile_updated',
        summary: 'Profile details updated',
      });
    }
    if (nextRoleIds) {
      this.activity.record({
        adminUserId: id,
        actorAdminUserId: actorId,
        action: 'role_updated',
        summary: 'Control Centre role assignment changed',
      });
    }
    if (input.status && input.status !== admin.status) {
      this.activity.record({
        adminUserId: id,
        actorAdminUserId: actorId,
        action: 'status_changed',
        summary: `Status changed to ${input.status}`,
        metadata: { from: admin.status, to: input.status },
      });
    }
    if (passwordHash) {
      this.activity.record({
        adminUserId: id,
        actorAdminUserId: actorId,
        action: 'password_changed',
        summary: 'Password updated from operator edit',
      });
    }

    return this.toRow(updated);
  }

  private async assertActorCanWrite(actorId: string) {
    const actor = await this.prisma.adminUser.findUnique({
      where: { id: actorId },
      select: { id: true, status: true },
    });
    if (!actor || actor.status !== 'active') {
      throw new ForbiddenException('Admin account is not active');
    }
  }

  private async resolveAssignableRoleIds(roleIds: string[]) {
    const unique = [...new Set(roleIds)];
    const roles = await this.prisma.role.findMany({
      where: {
        id: { in: unique },
        tenantId: null,
        isSystem: true,
        deletedAt: null,
        slug: { in: [...ASSIGNABLE_ROLE_SLUGS] },
      },
      select: { id: true },
    });
    if (roles.length !== unique.length) {
      throw new BadRequestException(
        'Assign only Control Centre roles (Platform Admin or Platform Operator)',
      );
    }
    return roles.map((row) => row.id);
  }

  private async assertNotLastPlatformAdmin(
    adminId: string,
    next: { nextStatus: string; nextRoleIds: string[] | null },
  ) {
    const platformAdminRole = await this.prisma.role.findFirst({
      where: {
        slug: SYSTEM_ROLES.PLATFORM_ADMIN,
        tenantId: null,
        isSystem: true,
      },
      select: { id: true },
    });
    if (!platformAdminRole) {
      return;
    }

    const holders = await this.prisma.adminUserRole.findMany({
      where: {
        roleId: platformAdminRole.id,
        adminUser: { status: 'active' },
      },
      select: { adminUserId: true },
    });
    const holderIds = new Set(holders.map((row) => row.adminUserId));
    if (holderIds.size > 1 || !holderIds.has(adminId)) {
      return;
    }

    const keepsRole = next.nextRoleIds
      ? next.nextRoleIds.includes(platformAdminRole.id)
      : true;
    if (next.nextStatus !== 'active' || !keepsRole) {
      throw new ForbiddenException(
        'Cannot remove or suspend the last Platform Admin',
      );
    }
  }

  private toActivityRow(row: {
    id: string;
    action: string;
    summary: string;
    ipAddress: string | null;
    createdAt: Date;
    actor: {
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
    } | null;
  }) {
    return {
      id: row.id,
      action: row.action,
      summary: row.summary,
      ipAddress: maskAdminIp(row.ipAddress),
      createdAt: row.createdAt.toISOString(),
      actor: row.actor
        ? {
            id: row.actor.id,
            name: displayName(
              row.actor.firstName,
              row.actor.lastName,
              row.actor.email,
            ),
            email: row.actor.email,
          }
        : null,
    };
  }

  private toRow(admin: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    status: string;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    roles: Array<{
      role: { id: string; name: string; slug: string };
    }>;
    _count: { sessions: number };
  }) {
    const roles = admin.roles.map((item) => item.role);
    return {
      id: admin.id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      name: displayName(admin.firstName, admin.lastName, admin.email),
      status: admin.status,
      lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
      createdAt: admin.createdAt.toISOString(),
      updatedAt: admin.updatedAt.toISOString(),
      sessionCount: admin._count.sessions,
      roles,
      role: roles.map((row) => row.name).join(', ') || 'Unassigned',
    };
  }
}
