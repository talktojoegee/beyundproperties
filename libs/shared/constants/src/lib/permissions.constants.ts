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
