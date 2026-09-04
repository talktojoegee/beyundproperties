import { PERMISSIONS, SYSTEM_ROLES } from '@saas/constants';
import { PrismaService } from '@saas/database';

const PLATFORM_PERMISSION_SEEDS = [
  {
    slug: PERMISSIONS.PLATFORM_ADMINS_READ,
    name: 'Read Platform Admins',
    description: 'View Control Centre operators and their assigned roles',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_ADMINS_WRITE,
    name: 'Manage Platform Admins',
    description: 'Create, update, and suspend Control Centre operators',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_REPORTS_READ,
    name: 'Generate Platform Reports',
    description: 'Generate and export Control Centre reports as PDF or Excel',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_SUPPORT_READ,
    name: 'Read Support Tickets',
    description: 'View tenant support tickets and conversation threads',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_SUPPORT_WRITE,
    name: 'Manage Support Tickets',
    description: 'Reply to, assign, and resolve tenant support tickets',
    module: 'platform',
  },
];

const PLATFORM_ADMIN_SLUGS = [
  PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ,
  PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE,
  PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ,
  PERMISSIONS.PLATFORM_MODEL_REGISTRY_WRITE,
  PERMISSIONS.PLATFORM_ADDON_CATALOG_READ,
  PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE,
  PERMISSIONS.PLATFORM_TENANTS_READ,
  PERMISSIONS.PLATFORM_TENANTS_WRITE,
  PERMISSIONS.PLATFORM_ADMINS_READ,
  PERMISSIONS.PLATFORM_ADMINS_WRITE,
  PERMISSIONS.PLATFORM_REPORTS_READ,
  PERMISSIONS.PLATFORM_SUPPORT_READ,
  PERMISSIONS.PLATFORM_SUPPORT_WRITE,
];

const PLATFORM_OPERATOR_SLUGS = [
  PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ,
  PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ,
  PERMISSIONS.PLATFORM_ADDON_CATALOG_READ,
  PERMISSIONS.PLATFORM_TENANTS_READ,
  PERMISSIONS.PLATFORM_ADMINS_READ,
  PERMISSIONS.PLATFORM_REPORTS_READ,
  PERMISSIONS.PLATFORM_SUPPORT_READ,
  PERMISSIONS.PLATFORM_SUPPORT_WRITE,
];

let bootstrapping: Promise<void> | null = null;

export function ensurePlatformControlRbac(prisma: PrismaService) {
  if (!bootstrapping) {
    bootstrapping = bootstrap(prisma).catch((error) => {
      bootstrapping = null;
      throw error;
    });
  }
  return bootstrapping;
}

async function bootstrap(prisma: PrismaService) {
  for (const permission of PLATFORM_PERMISSION_SEEDS) {
    await prisma.permission.upsert({
      where: { slug: permission.slug },
      create: permission,
      update: {
        name: permission.name,
        description: permission.description,
        module: permission.module,
      },
    });
  }

  const permissions = await prisma.permission.findMany({
    where: {
      slug: {
        in: [...new Set([...PLATFORM_ADMIN_SLUGS, ...PLATFORM_OPERATOR_SLUGS])],
      },
    },
    select: { id: true, slug: true },
  });
  const permissionBySlug = new Map(
    permissions.map((row) => [row.slug, row.id]),
  );

  await syncRole(
    prisma,
    SYSTEM_ROLES.PLATFORM_ADMIN,
    'Platform Admin',
    'Full Control Centre access — tenants, billing, operators, and reports',
    PLATFORM_ADMIN_SLUGS,
    permissionBySlug,
  );
  await syncRole(
    prisma,
    SYSTEM_ROLES.PLATFORM_OPERATOR,
    'Platform Operator',
    'Read-only Control Centre access — cannot manage other operators',
    PLATFORM_OPERATOR_SLUGS,
    permissionBySlug,
  );
}

async function syncRole(
  prisma: PrismaService,
  slug: string,
  name: string,
  description: string,
  slugs: string[],
  permissionBySlug: Map<string, string>,
) {
  const existing = await prisma.role.findFirst({
    where: { slug, tenantId: null, isSystem: true },
  });

  const role = existing
    ? await prisma.role.update({
        where: { id: existing.id },
        data: { name, description, isSystem: true, deletedAt: null },
      })
    : await prisma.role.create({
        data: {
          slug,
          name,
          description,
          isSystem: true,
          tenantId: null,
        },
      });

  const permissionIds = slugs
    .map((item) => permissionBySlug.get(item))
    .filter((id): id is string => Boolean(id));

  if (permissionIds.length === 0) {
    return;
  }

  await prisma.rolePermission.createMany({
    data: permissionIds.map((permissionId) => ({
      roleId: role.id,
      permissionId,
    })),
    skipDuplicates: true,
  });
}
