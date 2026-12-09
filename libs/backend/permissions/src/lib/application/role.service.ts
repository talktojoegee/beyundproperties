import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import {
  MANAGEABLE_DEFAULT_ROLE_SLUGS,
  PLATFORM_PERMISSION_MODULE,
  SYSTEM_ROLES,
  addonSlugFromRoleSlug,
  CORE_ADDON_SLUGS,
  isAddonRoleSlug,
  isAssignableSystemRoleSlug,
  isCorePermissionModule,
  isEditableDefaultRoleSlug,
  isManageableDefaultRoleSlug,
  isNonAssignableSystemRoleSlug,
  isReadableAddonEntitlement,
} from '@saas/constants';
import { PrismaService, Prisma, seedPermissionsAndRoles } from '@saas/database';
import {
  MembershipAccessMember,
  MembershipAuthorization,
  PermissionDefinition,
  RoleSummary,
} from '@saas/domain-identity';
import { TtlCache } from '@saas/utils';
import {
  CreateRoleInput,
  SetRolePermissionsInput,
  UpdateRoleInput,
} from '@saas/validation';

const MEMBERSHIP_AUTH_TTL_MS = 45_000;

type RoleWithPermissions = Prisma.RoleGetPayload<{
  include: { permissions: { include: { permission: true } } };
}>;

@Injectable()
export class RoleService implements OnModuleInit {
  private readonly membershipAuthCache = new TtlCache<MembershipAuthorization>(
    MEMBERSHIP_AUTH_TTL_MS,
  );
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    // Keep permission + system-role definitions up to date across runs.
    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await seedPermissionsAndRoles(tx);
    });
  }

  /**
   * Prefer a tenant override of a system role slug; fall back to the global template.
   */
  async resolveEffectiveSystemRole(
    tenantId: string,
    roleSlug: string,
    tx?: Prisma.TransactionClient | PrismaService,
  ) {
    const db = tx ?? this.prisma;
    const override = await db.role.findFirst({
      where: {
        tenantId,
        slug: roleSlug,
        deletedAt: null,
      },
    });
    if (override) {
      return override;
    }

    const global = await db.role.findFirst({
      where: {
        slug: roleSlug,
        tenantId: null,
        isSystem: true,
        deletedAt: null,
      },
    });

    if (!global) {
      throw new NotFoundException(`System role "${roleSlug}" not found`);
    }

    return global;
  }

  async assignSystemRoleBySlug(
    membershipId: string,
    roleSlug: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const db = tx ?? this.prisma;
    const membership = await db.tenantMembership.findFirst({
      where: { id: membershipId, deletedAt: null },
      select: { tenantId: true },
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    const role = await this.resolveEffectiveSystemRole(
      membership.tenantId,
      roleSlug,
      db,
    );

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
    const cached = this.membershipAuthCache.get(membershipId);
    if (cached) {
      return cached;
    }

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

    const auth: MembershipAuthorization = {
      membershipId,
      roleSlugs,
      permissions: [...permissionSet].sort(),
    };
    this.membershipAuthCache.set(membershipId, auth);
    return auth;
  }

  invalidateMembershipAuthorization(membershipId: string): void {
    this.membershipAuthCache.delete(membershipId);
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

    const satisfies = (permissions: Set<string>) =>
      mode === 'any'
        ? required.some((slug) => permissions.has(slug))
        : required.every((slug) => permissions.has(slug));

    if (satisfies(granted)) {
      return true;
    }

    // Tenant owners should have every permission for core modules and active
    // addons, even when addon roles were not linked (e.g. addon installed after
    // signup, or role links out of sync).
    if (auth.roleSlugs.includes(SYSTEM_ROLES.TENANT_OWNER)) {
      const membership = await this.prisma.tenantMembership.findFirst({
        where: { id: membershipId, deletedAt: null },
        select: { tenantId: true },
      });
      if (membership) {
        const assignable = await this.listAssignablePermissionCatalog(
          membership.tenantId,
        );
        const ownerEffective = new Set([
          ...granted,
          ...assignable.map((permission) => permission.slug),
        ]);
        if (satisfies(ownerEffective)) {
          return true;
        }
      }
    }

    return false;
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

  /**
   * Permissions a tenant admin may attach to custom roles:
   * core workspace modules + modules for currently active addons.
   * Platform Control Centre permissions are excluded.
   */
  async listAssignablePermissionCatalog(
    tenantId: string,
  ): Promise<PermissionDefinition[]> {
    const catalog = await this.listPermissionCatalog();
    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    return catalog.filter((permission) =>
      this.isPermissionAssignableToTenant(permission.module, activeAddonSlugs),
    );
  }

  async listCustomRoles(tenantId: string): Promise<RoleSummary[]> {
    const roles = await this.listRoles(tenantId);
    return roles.filter((role) => role.kind === 'custom');
  }

  /**
   * Default job templates (effective override or global) + custom roles for the Roles UI.
   */
  async listManageableRoles(tenantId: string): Promise<RoleSummary[]> {
    const roles = await this.prisma.role.findMany({
      where: {
        deletedAt: null,
        OR: [{ tenantId }, { tenantId: null, isSystem: true }],
      },
      include: {
        permissions: { include: { permission: true } },
      },
    });

    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    const tenantBySlug = new Map(
      roles
        .filter((role) => role.tenantId === tenantId)
        .map((role) => [role.slug, role] as const),
    );
    const globalBySlug = new Map(
      roles
        .filter((role) => role.tenantId === null)
        .map((role) => [role.slug, role] as const),
    );

    const defaults: RoleSummary[] = [];
    for (const slug of MANAGEABLE_DEFAULT_ROLE_SLUGS) {
      const effective = tenantBySlug.get(slug) ?? globalBySlug.get(slug);
      if (!effective) {
        continue;
      }
      defaults.push(
        this.toRoleSummary(effective, activeAddonSlugs, {
          tenantId,
        }),
      );
    }

    const customs = roles
      .filter(
        (role) =>
          role.tenantId === tenantId &&
          !role.isSystem &&
          !isManageableDefaultRoleSlug(role.slug),
      )
      .map((role) => this.toRoleSummary(role, activeAddonSlugs, { tenantId }))
      .sort((left, right) => left.name.localeCompare(right.name));

    return [...defaults, ...customs];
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

    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    const tenantSlugs = new Set(
      roles
        .filter((role) => role.tenantId === tenantId)
        .map((role) => role.slug),
    );

    return roles
      .filter((role) => {
        if (
          role.tenantId === null &&
          isManageableDefaultRoleSlug(role.slug) &&
          tenantSlugs.has(role.slug)
        ) {
          return false;
        }
        if (
          role.slug === SYSTEM_ROLES.PLATFORM_ADMIN ||
          role.slug === SYSTEM_ROLES.PLATFORM_OPERATOR
        ) {
          return false;
        }
        return true;
      })
      .map((role) => this.toRoleSummary(role, activeAddonSlugs, { tenantId }));
  }

  async listAssignableRoles(tenantId: string): Promise<RoleSummary[]> {
    const roles = await this.listRoles(tenantId);
    return roles.filter((role) => role.assignable);
  }

  async listMembershipsWithRoles(
    tenantId: string,
  ): Promise<MembershipAccessMember[]> {
    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { tenantId, deletedAt: null, status: 'active' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
      orderBy: [{ isOwner: 'desc' }, { createdAt: 'asc' }],
    });

    return memberships.map((membership) => ({
      membershipId: membership.id,
      userId: membership.user.id,
      email: membership.user.email,
      firstName: membership.user.firstName,
      lastName: membership.user.lastName,
      isOwner: membership.isOwner,
      status: membership.status,
      roles: membership.roles
        .filter((row) => !row.role.deletedAt)
        .map((row) =>
          this.toRoleSummary(row.role, activeAddonSlugs, { tenantId }),
        )
        .sort((left, right) => left.name.localeCompare(right.name)),
    }));
  }

  async createCustomRole(
    tenantId: string,
    input: CreateRoleInput,
  ): Promise<RoleSummary> {
    if (
      isManageableDefaultRoleSlug(input.slug) ||
      isNonAssignableSystemRoleSlug(input.slug) ||
      isAddonRoleSlug(input.slug)
    ) {
      throw new BadRequestException(
        `Slug "${input.slug}" is reserved for a system role`,
      );
    }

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
    await this.assertAssignablePermissionSlugs(
      tenantId,
      permissions.map((p) => p.slug),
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
      kind: 'custom' as const,
      addonSlug: null,
      assignable: true,
      removable: true,
      isOverride: false,
      editable: true,
      source: 'tenant',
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
    const role = await this.ensureTenantRoleOverride(tenantId, roleId);
    const permissions = await this.resolvePermissionsBySlugs(
      input.permissionSlugs,
    );
    await this.assertAssignablePermissionSlugs(
      tenantId,
      permissions.map((p) => p.slug),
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

    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    return this.toRoleSummary(
      {
        ...role,
        permissions: permissions.map((permission) => ({ permission })),
      },
      activeAddonSlugs,
      { tenantId },
    );
  }

  /**
   * Re-copy permissions from the global template onto a tenant override.
   * Leaves memberships on the override row (no remount churn).
   */
  async resetRoleToDefault(
    tenantId: string,
    roleId: string,
  ): Promise<RoleSummary> {
    const role = await this.prisma.role.findFirst({
      where: {
        id: roleId,
        tenantId,
        deletedAt: null,
        isSystem: true,
      },
      include: {
        permissions: { include: { permission: true } },
      },
    });

    if (!role || !isEditableDefaultRoleSlug(role.slug)) {
      throw new BadRequestException(
        'Only tenant overrides of default job roles can be reset.',
      );
    }

    const global = await this.prisma.role.findFirst({
      where: {
        slug: role.slug,
        tenantId: null,
        isSystem: true,
        deletedAt: null,
      },
      include: {
        permissions: { include: { permission: true } },
      },
    });

    if (!global) {
      throw new NotFoundException(
        `Global template for "${role.slug}" was not found`,
      );
    }

    await this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
      if (global.permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: global.permissions.map((rp) => ({
            roleId: role.id,
            permissionId: rp.permissionId,
          })),
        });
      }
    });

    const refreshed = await this.prisma.role.findFirstOrThrow({
      where: { id: role.id },
      include: {
        permissions: { include: { permission: true } },
      },
    });

    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    return this.toRoleSummary(refreshed, activeAddonSlugs, { tenantId });
  }

  /**
   * Copy-on-write: ensure permission edits land on a tenant-scoped role, never
   * the global system template. Remounts this tenant's UserRoles from the
   * global id to the override when cloning.
   */
  async ensureTenantRoleOverride(
    tenantId: string,
    roleId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<RoleWithPermissions> {
    const run = async (db: Prisma.TransactionClient) => {
      const role = await db.role.findFirst({
        where: {
          id: roleId,
          deletedAt: null,
          OR: [{ tenantId }, { tenantId: null, isSystem: true }],
        },
        include: {
          permissions: { include: { permission: true } },
        },
      });

      if (!role) {
        throw new NotFoundException('Role not found');
      }

      if (role.tenantId === tenantId) {
        if (!role.isSystem) {
          return role;
        }
        if (isEditableDefaultRoleSlug(role.slug)) {
          return role;
        }
        if (role.slug === SYSTEM_ROLES.TENANT_OWNER) {
          throw new BadRequestException(
            'The tenant-owner role cannot be edited from the workspace UI.',
          );
        }
        if (isAddonRoleSlug(role.slug)) {
          throw new BadRequestException(
            'Addon roles are managed by addon lifecycle and cannot be edited here.',
          );
        }
        throw new BadRequestException('This role cannot be edited.');
      }

      // Global template path
      if (!isEditableDefaultRoleSlug(role.slug)) {
        throw new BadRequestException(
          role.slug === SYSTEM_ROLES.TENANT_OWNER
            ? 'The tenant-owner role cannot be edited from the workspace UI.'
            : 'System roles cannot be edited in place. Only job-template defaults support tenant overrides.',
        );
      }

      const existing = await db.role.findFirst({
        where: {
          tenantId,
          slug: role.slug,
          deletedAt: null,
        },
        include: {
          permissions: { include: { permission: true } },
        },
      });

      let override = existing;
      if (existing && !existing.isSystem) {
        throw new ConflictException(
          `A custom role already uses the slug "${role.slug}". Rename or delete it before overriding the default role.`,
        );
      }
      if (!override) {
        const created = await db.role.create({
          data: {
            tenantId,
            slug: role.slug,
            name: role.name,
            description: role.description,
            isSystem: true,
          },
        });

        if (role.permissions.length > 0) {
          await db.rolePermission.createMany({
            data: role.permissions.map((rp) => ({
              roleId: created.id,
              permissionId: rp.permissionId,
            })),
          });
        }

        override = await db.role.findFirstOrThrow({
          where: { id: created.id },
          include: {
            permissions: { include: { permission: true } },
          },
        });
      }

      await this.remountTenantUserRoles(db, tenantId, role.id, override.id);
      return override;
    };

    if (tx) {
      return run(tx);
    }

    return this.prisma.$transaction((db) => run(db));
  }

  private async remountTenantUserRoles(
    db: Prisma.TransactionClient,
    tenantId: string,
    fromRoleId: string,
    toRoleId: string,
  ): Promise<void> {
    if (fromRoleId === toRoleId) {
      return;
    }

    const links = await db.userRole.findMany({
      where: {
        roleId: fromRoleId,
        membership: { tenantId, deletedAt: null },
      },
      select: { membershipId: true },
    });

    if (links.length === 0) {
      return;
    }

    await db.userRole.createMany({
      data: links.map((link) => ({
        membershipId: link.membershipId,
        roleId: toRoleId,
      })),
      skipDuplicates: true,
    });

    await db.userRole.deleteMany({
      where: {
        roleId: fromRoleId,
        membershipId: { in: links.map((link) => link.membershipId) },
      },
    });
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

    // One-time grant on install/activate — does not re-run on every access sync,
    // so admins can later remove addon roles from individual members.
    await this.assignRoleToActiveMemberships(tenantId, role.id);
    await this.syncTenantMembershipAccess(tenantId);
  }

  /** Ensures non-owner memberships keep baseline employee access. */
  async syncMembershipAccess(
    membershipId: string,
    tenantId: string,
    isOwner?: boolean,
    options?: { grantActiveAddons?: boolean },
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

    if (owner || options?.grantActiveAddons) {
      await this.grantActiveAddonRolesToMembership(membershipId, tenantId);
    }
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

  /** Grant every currently active addon role to one membership (used on join/provision). */
  async grantActiveAddonRolesToMembership(
    membershipId: string,
    tenantId: string,
  ): Promise<void> {
    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    if (activeAddonSlugs.size === 0) {
      return;
    }

    const addonRoles = await this.prisma.role.findMany({
      where: {
        tenantId,
        deletedAt: null,
        slug: { in: [...activeAddonSlugs].map((slug) => `addon-${slug}`) },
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
      include: {
        permissions: { include: { permission: true } },
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    let effectiveRole = role;
    if (role.tenantId === null && isAssignableSystemRoleSlug(role.slug)) {
      const resolved = await this.resolveEffectiveSystemRole(
        tenantId,
        role.slug,
      );
      if (resolved.id !== role.id) {
        const reloaded = await this.prisma.role.findFirst({
          where: { id: resolved.id, deletedAt: null },
          include: {
            permissions: { include: { permission: true } },
          },
        });
        if (!reloaded) {
          throw new NotFoundException('Role not found');
        }
        effectiveRole = reloaded;
      }
    }

    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    const summary = this.toRoleSummary(effectiveRole, activeAddonSlugs, {
      tenantId,
    });
    if (!summary.assignable) {
      throw new BadRequestException(
        this.describeNonAssignableRole(summary.slug, 'assign'),
      );
    }

    await this.prisma.userRole.upsert({
      where: {
        membershipId_roleId: {
          membershipId,
          roleId: effectiveRole.id,
        },
      },
      create: { membershipId, roleId: effectiveRole.id },
      update: {},
    });
    this.invalidateMembershipAuthorization(membershipId);
  }

  async unassignRoleFromMembership(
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
      include: {
        permissions: { include: { permission: true } },
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const activeAddonSlugs = await this.getActiveAddonSlugs(tenantId);
    const summary = this.toRoleSummary(role, activeAddonSlugs, { tenantId });
    if (!summary.removable) {
      throw new BadRequestException(
        this.describeNonAssignableRole(summary.slug, 'remove'),
      );
    }

    if (!membership.isOwner && role.slug === SYSTEM_ROLES.EMPLOYEE) {
      throw new BadRequestException(
        'The employee role is required for non-owner members and cannot be removed.',
      );
    }

    const existing = await this.prisma.userRole.findUnique({
      where: { membershipId_roleId: { membershipId, roleId } },
    });
    if (!existing) {
      throw new NotFoundException('Role is not assigned to this member');
    }

    await this.prisma.userRole.delete({
      where: { membershipId_roleId: { membershipId, roleId } },
    });
    this.invalidateMembershipAuthorization(membershipId);
  }

  private async assignRoleToActiveMemberships(
    tenantId: string,
    roleId: string,
  ): Promise<void> {
    const memberships = await this.prisma.tenantMembership.findMany({
      where: { tenantId, deletedAt: null, status: 'active' },
      select: { id: true },
    });

    if (memberships.length === 0) {
      return;
    }

    await this.prisma.userRole.createMany({
      data: memberships.map((membership) => ({
        membershipId: membership.id,
        roleId,
      })),
      skipDuplicates: true,
    });
  }

  private async getActiveAddonSlugs(tenantId: string): Promise<Set<string>> {
    const rows = await this.prisma.tenantAddon.findMany({
      where: { tenantId },
      include: { addon: { select: { slug: true } } },
    });

    const slugs = new Set<string>(CORE_ADDON_SLUGS);
    for (const row of rows) {
      if (
        isReadableAddonEntitlement({
          status: row.status,
          trialEndsAt: row.trialEndsAt,
          graceEndsAt: row.graceEndsAt,
        })
      ) {
        slugs.add(row.addon.slug);
      }
    }
    return slugs;
  }

  private toRoleSummary(
    role: {
      id: string;
      slug: string;
      name: string;
      description: string | null;
      isSystem: boolean;
      tenantId?: string | null;
      permissions: Array<{ permission: { slug: string } }>;
    },
    activeAddonSlugs: Set<string>,
    context?: { tenantId: string },
  ): RoleSummary {
    const addonSlug = addonSlugFromRoleSlug(role.slug);
    const kind: RoleSummary['kind'] = addonSlug
      ? 'addon'
      : role.isSystem
        ? 'system'
        : 'custom';

    let assignable = false;
    let removable = false;

    if (kind === 'custom') {
      assignable = true;
      removable = true;
    } else if (kind === 'system') {
      assignable = isAssignableSystemRoleSlug(role.slug);
      removable = assignable;
    } else if (kind === 'addon' && addonSlug) {
      const active = activeAddonSlugs.has(addonSlug);
      assignable = active;
      removable = active;
    }

    if (isNonAssignableSystemRoleSlug(role.slug)) {
      assignable = false;
      removable = false;
    }

    const source: RoleSummary['source'] =
      role.tenantId == null ? 'global' : 'tenant';
    const isOverride =
      Boolean(context?.tenantId) &&
      role.tenantId === context?.tenantId &&
      role.isSystem &&
      isManageableDefaultRoleSlug(role.slug);
    const editable =
      kind === 'custom' ||
      (isEditableDefaultRoleSlug(role.slug) &&
        (source === 'global' || isOverride));

    return {
      id: role.id,
      slug: role.slug,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      permissionSlugs: role.permissions.map((rp) => rp.permission.slug),
      kind,
      addonSlug,
      assignable,
      removable,
      isOverride,
      editable,
      source,
    };
  }

  private describeNonAssignableRole(
    slug: string,
    action: 'assign' | 'remove',
  ): string {
    if (isNonAssignableSystemRoleSlug(slug)) {
      return `The "${slug}" role cannot be ${action}ed manually.`;
    }
    if (isAddonRoleSlug(slug)) {
      return `Addon role "${slug}" is only available while that addon is active.`;
    }
    return `Role "${slug}" cannot be ${action}ed manually.`;
  }

  private async assertAssignablePermissionSlugs(
    tenantId: string,
    slugs: string[],
  ): Promise<void> {
    if (slugs.length === 0) {
      return;
    }

    const assignable = await this.listAssignablePermissionCatalog(tenantId);
    const allowed = new Set(assignable.map((item) => item.slug));
    const rejected = slugs.filter((slug) => !allowed.has(slug));
    if (rejected.length > 0) {
      throw new BadRequestException(
        `These permissions are not available for this workspace (inactive addon or platform-only): ${rejected.join(', ')}`,
      );
    }
  }

  private isPermissionAssignableToTenant(
    module: string,
    activeAddonSlugs: Set<string>,
  ): boolean {
    if (module === PLATFORM_PERMISSION_MODULE) {
      return false;
    }
    if (isCorePermissionModule(module)) {
      return true;
    }
    return activeAddonSlugs.has(module);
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
