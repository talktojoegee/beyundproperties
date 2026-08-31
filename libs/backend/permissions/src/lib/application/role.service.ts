import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { SYSTEM_ROLES } from '@saas/constants';
import { PrismaService, Prisma, seedPermissionsAndRoles } from '@saas/database';
import {
  MembershipAuthorization,
  PermissionDefinition,
  RoleSummary,
} from '@saas/domain-identity';
import {
  CreateRoleInput,
  SetRolePermissionsInput,
  UpdateRoleInput,
} from '@saas/validation';

@Injectable()
export class RoleService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    // Keep permission + system-role definitions up to date across runs.
    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await seedPermissionsAndRoles(tx);
    });
  }

  async assignSystemRoleBySlug(
    membershipId: string,
    roleSlug: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const db = tx ?? this.prisma;
    const role = await db.role.findFirst({
      where: {
        slug: roleSlug,
        tenantId: null,
        isSystem: true,
        deletedAt: null,
      },
    });

    if (!role) {
      throw new NotFoundException(`System role "${roleSlug}" not found`);
    }

    await db.userRole.upsert({
      where: {
        membershipId_roleId: { membershipId, roleId: role.id },
      },
      create: { membershipId, roleId: role.id },
      update: {},
    });
  }

  async assignOwnerOnRegistration(membershipId: string): Promise<void> {
    await this.assignSystemRoleBySlug(membershipId, SYSTEM_ROLES.TENANT_OWNER);
  }

  async getMembershipAuthorization(
    membershipId: string,
  ): Promise<MembershipAuthorization> {
    const userRoles = await this.prisma.userRole.findMany({
      where: { membershipId },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    const roleSlugs: string[] = [];
    const permissionSet = new Set<string>();

    for (const userRole of userRoles) {
      if (userRole.role.deletedAt) {
        continue;
      }
      roleSlugs.push(userRole.role.slug);
      for (const rp of userRole.role.permissions) {
        permissionSet.add(rp.permission.slug);
      }
    }

    return {
      membershipId,
      roleSlugs,
      permissions: [...permissionSet].sort(),
    };
  }

  async hasPermissions(
    membershipId: string,
    required: string[],
    mode: 'all' | 'any' = 'all',
  ): Promise<boolean> {
    if (required.length === 0) {
      return true;
    }

    const auth = await this.getMembershipAuthorization(membershipId);
    const granted = new Set(auth.permissions);

    if (mode === 'any') {
      return required.some((p) => granted.has(p));
    }

    return required.every((p) => granted.has(p));
  }

  async listPermissionCatalog(): Promise<PermissionDefinition[]> {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { slug: 'asc' }],
    });

    return permissions.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      module: p.module,
    }));
  }

  async listRoles(tenantId: string): Promise<RoleSummary[]> {
    const roles = await this.prisma.role.findMany({
      where: {
        deletedAt: null,
        OR: [{ tenantId }, { tenantId: null, isSystem: true }],
      },
      include: {
        permissions: { include: { permission: true } },
      },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });

    return roles.map((role) => ({
      id: role.id,
      slug: role.slug,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      permissionSlugs: role.permissions.map((rp) => rp.permission.slug),
    }));
  }

  async createCustomRole(
    tenantId: string,
    input: CreateRoleInput,
  ): Promise<RoleSummary> {
    const existing = await this.prisma.role.findFirst({
      where: {
        tenantId,
        slug: input.slug,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new ConflictException('Role slug already exists for this tenant');
    }

    const permissions = await this.resolvePermissionsBySlugs(
      input.permissionSlugs,
    );

    const role = (await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const created = await tx.role.create({
          data: {
            tenantId,
            slug: input.slug,
            name: input.name,
            description: input.description,
            isSystem: false,
          },
        });

        if (permissions.length > 0) {
          await tx.rolePermission.createMany({
            data: permissions.map((p) => ({
              roleId: created.id,
              permissionId: p.id,
            })),
          });
        }

        return created;
      },
    )) as Prisma.RoleGetPayload<object>;

    return {
      id: role.id,
      slug: role.slug,
      name: role.name,
      description: role.description,
      isSystem: false,
      permissionSlugs: permissions.map((p) => p.slug),
    };
  }

  async updateCustomRole(
    tenantId: string,
    roleId: string,
    input: UpdateRoleInput,
  ): Promise<RoleSummary> {
    const role = await this.getEditableRole(tenantId, roleId);

    const updated = await this.prisma.role.update({
      where: { id: role.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
      },
      include: {
        permissions: { include: { permission: true } },
      },
    });

    return {
      id: updated.id,
      slug: updated.slug,
      name: updated.name,
      description: updated.description,
      isSystem: updated.isSystem,
      permissionSlugs: updated.permissions.map((rp) => rp.permission.slug),
    };
  }

  async deleteCustomRole(tenantId: string, roleId: string): Promise<void> {
    const role = await this.getEditableRole(tenantId, roleId);

    await this.prisma.role.update({
      where: { id: role.id },
      data: { deletedAt: new Date() },
    });
  }

  async setRolePermissions(
    tenantId: string,
    roleId: string,
    input: SetRolePermissionsInput,
  ): Promise<RoleSummary> {
    const role = await this.getEditableRole(tenantId, roleId);
    const permissions = await this.resolvePermissionsBySlugs(
      input.permissionSlugs,
    );

    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
      if (permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: permissions.map((p) => ({
            roleId: role.id,
            permissionId: p.id,
          })),
        });
      }
    });

    return {
      id: role.id,
      slug: role.slug,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      permissionSlugs: permissions.map((p) => p.slug),
    };
  }

  async ensureCatalogAddonPermissions(
    slug: string,
    name: string,
  ): Promise<string[]> {
    const readSlug = `${slug}:read`;

    await this.prisma.permission.upsert({
      where: { slug: readSlug },
      create: {
        slug: readSlug,
        name: `Read ${name}`,
        description: `Access the ${name} addon`,
        module: slug,
      },
      update: {
        name: `Read ${name}`,
        description: `Access the ${name} addon`,
        module: slug,
      },
    });

    return [readSlug];
  }

  async grantAddonAccessToTenant(
    tenantId: string,
    addonSlug: string,
    permissionSlugs: string[],
  ): Promise<void> {
    if (permissionSlugs.length === 0) {
      return;
    }

    const permissions = await this.resolvePermissionsBySlugs(permissionSlugs);
    const role = await this.findOrCreateAddonRole(tenantId, addonSlug);

    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
      if (permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: role.id,
            permissionId: permission.id,
          })),
          skipDuplicates: true,
        });
      }
    });

    await this.syncTenantMembershipAccess(tenantId);
  }

  /** Ensures non-owner memberships can browse marketplace and use installed addons. */
  async syncMembershipAccess(
    membershipId: string,
    tenantId: string,
    isOwner?: boolean,
  ): Promise<void> {
    let owner = isOwner;
    if (owner === undefined) {
      const membership = await this.prisma.tenantMembership.findFirst({
        where: {
          id: membershipId,
          tenantId,
          deletedAt: null,
          status: 'active',
        },
        select: { isOwner: true },
      });

      if (!membership) {
        return;
      }

      owner = membership.isOwner;
    }

    if (!owner) {
      await this.assignSystemRoleBySlug(membershipId, SYSTEM_ROLES.EMPLOYEE);
    }

    const addonRoles = await this.prisma.role.findMany({
      where: {
        tenantId,
        slug: { startsWith: 'addon-' },
        deletedAt: null,
      },
      select: { id: true },
    });

    if (addonRoles.length === 0) {
      return;
    }

    await this.prisma.userRole.createMany({
      data: addonRoles.map((role) => ({
        membershipId,
        roleId: role.id,
      })),
      skipDuplicates: true,
    });
  }

  async syncTenantMembershipAccess(tenantId: string): Promise<void> {
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { tenantId, deletedAt: null, status: 'active' },
      select: { id: true, isOwner: true },
    });

    for (const membership of memberships) {
      await this.syncMembershipAccess(
        membership.id,
        tenantId,
        membership.isOwner,
      );
    }
  }

  async revokeAddonAccessFromTenant(
    tenantId: string,
    addonSlug: string,
  ): Promise<void> {
    const roleSlug = `addon-${addonSlug}`;
    const role = await this.prisma.role.findFirst({
      where: { tenantId, slug: roleSlug, deletedAt: null },
    });

    if (!role) {
      return;
    }

    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.userRole.deleteMany({ where: { roleId: role.id } });
      await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
    });
  }

  private async findOrCreateAddonRole(tenantId: string, addonSlug: string) {
    const roleSlug = `addon-${addonSlug}`;

    const activeRole = await this.prisma.role.findFirst({
      where: { tenantId, slug: roleSlug, deletedAt: null },
    });
    if (activeRole) {
      return activeRole;
    }

    const archivedRole = await this.prisma.role.findFirst({
      where: { tenantId, slug: roleSlug, deletedAt: { not: null } },
      orderBy: { updatedAt: 'desc' },
    });
    if (archivedRole) {
      return this.prisma.role.update({
        where: { id: archivedRole.id },
        data: { deletedAt: null },
      });
    }

    return this.prisma.role.create({
      data: {
        tenantId,
        slug: roleSlug,
        name: `Addon: ${addonSlug}`,
        description: `Auto-managed access for the ${addonSlug} addon`,
        isSystem: true,
      },
    });
  }

  async assignRoleToMembership(
    tenantId: string,
    membershipId: string,
    roleId: string,
  ): Promise<void> {
    const membership = await this.prisma.tenantMembership.findFirst({
      where: { id: membershipId, tenantId, deletedAt: null, status: 'active' },
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    const role = await this.prisma.role.findFirst({
      where: {
        id: roleId,
        deletedAt: null,
        OR: [{ tenantId }, { tenantId: null, isSystem: true }],
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    await this.prisma.userRole.upsert({
      where: { membershipId_roleId: { membershipId, roleId } },
      create: { membershipId, roleId },
      update: {},
    });
  }

  private async getEditableRole(tenantId: string, roleId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, tenantId, deletedAt: null, isSystem: false },
    });

    if (!role) {
      throw new NotFoundException('Custom role not found');
    }

    return role;
  }

  private async resolvePermissionsBySlugs(slugs: string[]) {
    if (slugs.length === 0) {
      return [];
    }

    const permissions = await this.prisma.permission.findMany({
      where: { slug: { in: slugs } },
    });

    if (permissions.length !== slugs.length) {
      throw new NotFoundException('One or more permissions were not found');
    }

    return permissions;
  }
}
