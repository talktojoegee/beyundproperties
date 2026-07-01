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
} as const;

export type PermissionSlug = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSION_SLUGS: PermissionSlug[] =
  Object.values(PERMISSIONS);
