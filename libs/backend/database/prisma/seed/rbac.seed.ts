import { PERMISSIONS, SYSTEM_ROLES } from '@saas/constants';
import { Prisma } from '../../src/generated/prisma/client';

export interface PermissionSeed {
  slug: string;
  name: string;
  description: string;
  module: string;
}

export const PERMISSION_SEEDS: PermissionSeed[] = [
  {
    slug: PERMISSIONS.USER_READ,
    name: 'Read Users',
    description: 'View users in the tenant',
    module: 'users',
  },
  {
    slug: PERMISSIONS.USER_CREATE,
    name: 'Create Users',
    description: 'Invite and create users',
    module: 'users',
  },
  {
    slug: PERMISSIONS.USER_UPDATE,
    name: 'Update Users',
    description: 'Update user profiles and roles',
    module: 'users',
  },
  {
    slug: PERMISSIONS.USER_DELETE,
    name: 'Delete Users',
    description: 'Remove users from the tenant',
    module: 'users',
  },
  {
    slug: PERMISSIONS.ROLE_READ,
    name: 'Read Roles',
    description: 'View roles and permissions',
    module: 'roles',
  },
  {
    slug: PERMISSIONS.ROLE_CREATE,
    name: 'Create Roles',
    description: 'Create custom roles',
    module: 'roles',
  },
  {
    slug: PERMISSIONS.ROLE_UPDATE,
    name: 'Update Roles',
    description: 'Update roles and assign permissions',
    module: 'roles',
  },
  {
    slug: PERMISSIONS.ROLE_DELETE,
    name: 'Delete Roles',
    description: 'Delete custom roles',
    module: 'roles',
  },
  {
    slug: PERMISSIONS.PERMISSION_READ,
    name: 'Read Permission Catalog',
    description: 'View available permissions',
    module: 'permissions',
  },
  {
    slug: PERMISSIONS.TENANT_READ,
    name: 'Read Tenant',
    description: 'View tenant profile and settings',
    module: 'tenant',
  },
  {
    slug: PERMISSIONS.TENANT_UPDATE,
    name: 'Update Tenant',
    description: 'Update tenant settings and branding',
    module: 'tenant',
  },
  {
    slug: PERMISSIONS.PROPERTY_READ,
    name: 'Read Properties',
    description: 'View properties',
    module: 'properties',
  },
  {
    slug: PERMISSIONS.PROPERTY_CREATE,
    name: 'Create Properties',
    description: 'Create properties',
    module: 'properties',
  },
  {
    slug: PERMISSIONS.PROPERTY_UPDATE,
    name: 'Update Properties',
    description: 'Update properties',
    module: 'properties',
  },
  {
    slug: PERMISSIONS.PROPERTY_DELETE,
    name: 'Delete Properties',
    description: 'Delete properties',
    module: 'properties',
  },
  {
    slug: PERMISSIONS.MARKETPLACE_READ,
    name: 'Read Marketplace',
    description: 'Browse the addon marketplace catalog',
    module: 'marketplace',
  },
  {
    slug: PERMISSIONS.ADDON_INSTALL,
    name: 'Install Addons',
    description: 'Install and trial addons for the tenant',
    module: 'marketplace',
  },
  {
    slug: PERMISSIONS.ADDON_MANAGE,
    name: 'Manage Addons',
    description: 'Activate, deactivate, and uninstall addons',
    module: 'marketplace',
  },
  {
    slug: PERMISSIONS.BILLING_READ,
    name: 'Read Billing',
    description: 'View subscriptions and billing status',
    module: 'billing',
  },
  {
    slug: PERMISSIONS.BILLING_CHECKOUT,
    name: 'Checkout',
    description: 'Start checkout for addon subscriptions',
    module: 'billing',
  },
  {
    slug: PERMISSIONS.BILLING_MANAGE,
    name: 'Manage Billing',
    description: 'Cancel subscriptions and manage billing',
    module: 'billing',
  },
  {
    slug: PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ,
    name: 'Read Model Settings',
    description:
      'View global model settings (features, families, resolutions, aspect ratios, providers)',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE,
    name: 'Manage Model Settings',
    description:
      'Create, edit, and delete global model settings (features, families, resolutions, aspect ratios, providers)',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ,
    name: 'Read Model Registry',
    description: 'View global model registry entries',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_MODEL_REGISTRY_WRITE,
    name: 'Manage Model Registry',
    description: 'Create, edit, and delete global model registry entries',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_ADDON_CATALOG_READ,
    name: 'Read Addon Catalog',
    description: 'View marketplace addon prices, intervals, and trial settings',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE,
    name: 'Manage Addon Catalog',
    description:
      'Update marketplace addon prices, billing interval, and trial length',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_TENANTS_READ,
    name: 'Read Platform Tenants',
    description:
      'View all workspaces, members, addon adoption, and tenant counters',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_TENANTS_WRITE,
    name: 'Manage Platform Tenants',
    description:
      'Provision and update workspaces from the platform control centre',
    module: 'platform',
  },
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
    slug: PERMISSIONS.PLATFORM_EMAILS_READ,
    name: 'Read Email Templates',
    description:
      'View transactional email templates, automations, and delivery logs',
    module: 'platform',
  },
  {
    slug: PERMISSIONS.PLATFORM_EMAILS_WRITE,
    name: 'Manage Email Templates',
    description: 'Edit email templates, automations, and send test messages',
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

export interface SystemRoleSeed {
  slug: string;
  name: string;
  description: string;
  permissionSlugs: string[];
}

export const SYSTEM_ROLE_SEEDS: SystemRoleSeed[] = [
  {
    slug: SYSTEM_ROLES.TENANT_OWNER,
    name: 'Tenant Owner',
    description: 'Full access to all tenant features',
    permissionSlugs: PERMISSION_SEEDS.map((p) => p.slug),
  },
  {
    slug: SYSTEM_ROLES.ADMINISTRATOR,
    name: 'Administrator',
    description: 'Manage users, roles, and tenant settings',
    permissionSlugs: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_CREATE,
      PERMISSIONS.USER_UPDATE,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.ROLE_CREATE,
      PERMISSIONS.ROLE_UPDATE,
      PERMISSIONS.PERMISSION_READ,
      PERMISSIONS.TENANT_READ,
      PERMISSIONS.TENANT_UPDATE,
      PERMISSIONS.PROPERTY_READ,
      PERMISSIONS.PROPERTY_CREATE,
      PERMISSIONS.PROPERTY_UPDATE,
      PERMISSIONS.PROPERTY_DELETE,
      PERMISSIONS.MARKETPLACE_READ,
      PERMISSIONS.ADDON_INSTALL,
      PERMISSIONS.BILLING_READ,
      PERMISSIONS.BILLING_CHECKOUT,
      PERMISSIONS.BILLING_MANAGE,
    ],
  },
  {
    slug: SYSTEM_ROLES.MANAGER,
    name: 'Manager',
    description: 'Manage properties and team members',
    permissionSlugs: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.ROLE_READ,
      PERMISSIONS.TENANT_READ,
      PERMISSIONS.PROPERTY_READ,
      PERMISSIONS.PROPERTY_CREATE,
      PERMISSIONS.PROPERTY_UPDATE,
      PERMISSIONS.MARKETPLACE_READ,
      PERMISSIONS.ADDON_INSTALL,
      PERMISSIONS.BILLING_READ,
      PERMISSIONS.BILLING_CHECKOUT,
    ],
  },
  {
    slug: SYSTEM_ROLES.PROPERTY_MANAGER,
    name: 'Property Manager',
    description: 'Manage properties and units',
    permissionSlugs: [
      PERMISSIONS.TENANT_READ,
      PERMISSIONS.PROPERTY_READ,
      PERMISSIONS.PROPERTY_CREATE,
      PERMISSIONS.PROPERTY_UPDATE,
    ],
  },
  {
    slug: SYSTEM_ROLES.AGENT,
    name: 'Agent',
    description: 'Field agent with read access',
    permissionSlugs: [
      PERMISSIONS.TENANT_READ,
      PERMISSIONS.PROPERTY_READ,
      PERMISSIONS.USER_READ,
    ],
  },
  {
    slug: SYSTEM_ROLES.HR,
    name: 'HR',
    description: 'Human resources staff',
    permissionSlugs: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_UPDATE,
      PERMISSIONS.TENANT_READ,
    ],
  },
  {
    slug: SYSTEM_ROLES.ACCOUNTANT,
    name: 'Accountant',
    description: 'Financial operations staff',
    permissionSlugs: [PERMISSIONS.TENANT_READ, PERMISSIONS.PROPERTY_READ],
  },
  {
    slug: SYSTEM_ROLES.EMPLOYEE,
    name: 'Employee',
    description: 'Basic employee access',
    permissionSlugs: [
      PERMISSIONS.TENANT_READ,
      PERMISSIONS.MARKETPLACE_READ,
      PERMISSIONS.ADDON_INSTALL,
    ],
  },
  {
    slug: SYSTEM_ROLES.PLATFORM_ADMIN,
    name: 'Platform Admin',
    description:
      'Full Control Centre access — tenants, billing, operators, and reports',
    permissionSlugs: [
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
      PERMISSIONS.PLATFORM_EMAILS_READ,
      PERMISSIONS.PLATFORM_EMAILS_WRITE,
      PERMISSIONS.PLATFORM_SUPPORT_READ,
      PERMISSIONS.PLATFORM_SUPPORT_WRITE,
    ],
  },
  {
    slug: SYSTEM_ROLES.PLATFORM_OPERATOR,
    name: 'Platform Operator',
    description:
      'Read-only Control Centre access — cannot manage other operators',
    permissionSlugs: [
      PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ,
      PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ,
      PERMISSIONS.PLATFORM_ADDON_CATALOG_READ,
      PERMISSIONS.PLATFORM_TENANTS_READ,
      PERMISSIONS.PLATFORM_ADMINS_READ,
      PERMISSIONS.PLATFORM_REPORTS_READ,
      PERMISSIONS.PLATFORM_EMAILS_READ,
      PERMISSIONS.PLATFORM_SUPPORT_READ,
      PERMISSIONS.PLATFORM_SUPPORT_WRITE,
    ],
  },
];

export async function seedPermissionsAndRoles(
  tx: Prisma.TransactionClient,
): Promise<void> {
  for (const permission of PERMISSION_SEEDS) {
    await tx.permission.upsert({
      where: { slug: permission.slug },
      create: permission,
      update: {
        name: permission.name,
        description: permission.description,
        module: permission.module,
      },
    });
  }

  const allPermissions = await tx.permission.findMany();
  const permissionBySlug = new Map(allPermissions.map((p) => [p.slug, p.id]));

  for (const roleSeed of SYSTEM_ROLE_SEEDS) {
    const existing = await tx.role.findFirst({
      where: { slug: roleSeed.slug, tenantId: null, isSystem: true },
    });

    const role = existing
      ? await tx.role.update({
          where: { id: existing.id },
          data: {
            name: roleSeed.name,
            description: roleSeed.description,
            isSystem: true,
          },
        })
      : await tx.role.create({
          data: {
            slug: roleSeed.slug,
            name: roleSeed.name,
            description: roleSeed.description,
            isSystem: true,
            tenantId: null,
          },
        });

    await tx.rolePermission.deleteMany({ where: { roleId: role.id } });

    const permissionIds = roleSeed.permissionSlugs
      .map((slug) => permissionBySlug.get(slug))
      .filter((id): id is string => Boolean(id));

    if (permissionIds.length > 0) {
      await tx.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({
          roleId: role.id,
          permissionId,
        })),
        skipDuplicates: true,
      });
    }
  }
}
