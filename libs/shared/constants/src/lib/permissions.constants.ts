/** System role slugs (global templates, tenantId = null). */
export const SYSTEM_ROLES = {
  TENANT_OWNER: 'tenant-owner',
  ADMINISTRATOR: 'administrator',
  MANAGER: 'manager',
  AGENT: 'agent',
  HR: 'hr',
  ACCOUNTANT: 'accountant',
  PROPERTY_MANAGER: 'property-manager',
  EMPLOYEE: 'employee',
  PLATFORM_ADMIN: 'platform-admin',
  PLATFORM_OPERATOR: 'platform-operator',
} as const;

export type SystemRoleSlug = (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES];

/** Job-template system roles that tenants may manually assign. */
export const ASSIGNABLE_SYSTEM_ROLE_SLUGS: readonly SystemRoleSlug[] = [
  SYSTEM_ROLES.ADMINISTRATOR,
  SYSTEM_ROLES.MANAGER,
  SYSTEM_ROLES.AGENT,
  SYSTEM_ROLES.HR,
  SYSTEM_ROLES.ACCOUNTANT,
  SYSTEM_ROLES.PROPERTY_MANAGER,
  SYSTEM_ROLES.EMPLOYEE,
] as const;

/**
 * Default roles shown in Roles & permissions.
 * Includes tenant-owner (read-only) plus editable job templates.
 */
export const MANAGEABLE_DEFAULT_ROLE_SLUGS: readonly SystemRoleSlug[] = [
  SYSTEM_ROLES.TENANT_OWNER,
  ...ASSIGNABLE_SYSTEM_ROLE_SLUGS,
] as const;

/** Default roles whose permissions a tenant may override locally. */
export const EDITABLE_DEFAULT_ROLE_SLUGS: readonly SystemRoleSlug[] =
  ASSIGNABLE_SYSTEM_ROLE_SLUGS;

/** System roles that must never be assigned/unassigned via the team-access UI/API. */
export const NON_ASSIGNABLE_SYSTEM_ROLE_SLUGS: readonly SystemRoleSlug[] = [
  SYSTEM_ROLES.TENANT_OWNER,
  SYSTEM_ROLES.PLATFORM_ADMIN,
  SYSTEM_ROLES.PLATFORM_OPERATOR,
] as const;

export function isAddonRoleSlug(slug: string): boolean {
  return slug.startsWith('addon-');
}

export function addonSlugFromRoleSlug(roleSlug: string): string | null {
  if (!isAddonRoleSlug(roleSlug)) {
    return null;
  }
  return roleSlug.slice('addon-'.length) || null;
}

export function isAssignableSystemRoleSlug(slug: string): boolean {
  return (ASSIGNABLE_SYSTEM_ROLE_SLUGS as readonly string[]).includes(slug);
}

export function isEditableDefaultRoleSlug(slug: string): boolean {
  return (EDITABLE_DEFAULT_ROLE_SLUGS as readonly string[]).includes(slug);
}

export function isManageableDefaultRoleSlug(slug: string): boolean {
  return (MANAGEABLE_DEFAULT_ROLE_SLUGS as readonly string[]).includes(slug);
}

export function isNonAssignableSystemRoleSlug(slug: string): boolean {
  return (NON_ASSIGNABLE_SYSTEM_ROLE_SLUGS as readonly string[]).includes(slug);
}

/** Permission modules always available when editing tenant roles (not addon-gated). */
export const CORE_PERMISSION_MODULES = [
  'users',
  'roles',
  'permissions',
  'tenant',
  'marketplace',
  'billing',
] as const;

/** Permission modules reserved for Control Centre — never assignable on tenant roles. */
export const PLATFORM_PERMISSION_MODULE = 'platform';

export function isCorePermissionModule(module: string): boolean {
  return (CORE_PERMISSION_MODULES as readonly string[]).includes(module);
}

/** Core permission slugs (resource:action). */
export const PERMISSIONS = {
  USER_READ: 'user:read',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',

  ROLE_READ: 'role:read',
  ROLE_CREATE: 'role:create',
  ROLE_UPDATE: 'role:update',
  ROLE_DELETE: 'role:delete',

  PERMISSION_READ: 'permission:read',

  TENANT_READ: 'tenant:read',
  TENANT_UPDATE: 'tenant:update',

  PROPERTY_READ: 'property:read',
  PROPERTY_CREATE: 'property:create',
  PROPERTY_UPDATE: 'property:update',
  PROPERTY_DELETE: 'property:delete',

  MARKETPLACE_READ: 'marketplace:read',
  ADDON_INSTALL: 'addon:install',
  ADDON_MANAGE: 'addon:manage',

  BILLING_READ: 'billing:read',
  BILLING_CHECKOUT: 'billing:checkout',
  BILLING_MANAGE: 'billing:manage',

  PLATFORM_MODEL_SETTINGS_READ: 'platform:model-settings:read',
  PLATFORM_MODEL_SETTINGS_WRITE: 'platform:model-settings:write',
  PLATFORM_MODEL_REGISTRY_READ: 'platform:model-registry:read',
  PLATFORM_MODEL_REGISTRY_WRITE: 'platform:model-registry:write',
  PLATFORM_ADDON_CATALOG_READ: 'platform:addon-catalog:read',
  PLATFORM_ADDON_CATALOG_WRITE: 'platform:addon-catalog:write',
  PLATFORM_TENANTS_READ: 'platform:tenants:read',
  PLATFORM_TENANTS_WRITE: 'platform:tenants:write',
  PLATFORM_ADMINS_READ: 'platform:admins:read',
  PLATFORM_ADMINS_WRITE: 'platform:admins:write',
  PLATFORM_REPORTS_READ: 'platform:reports:read',
  PLATFORM_EMAILS_READ: 'platform:emails:read',
  PLATFORM_EMAILS_WRITE: 'platform:emails:write',
  PLATFORM_SUPPORT_READ: 'platform:support:read',
  PLATFORM_SUPPORT_WRITE: 'platform:support:write',
} as const;

export type PermissionSlug = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSION_SLUGS: PermissionSlug[] =
  Object.values(PERMISSIONS);
