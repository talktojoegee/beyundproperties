export const APP_NAME = 'workspace-engine';
export const API_VERSION = 'v1';
export const API_PREFIX = `api/${API_VERSION}`;

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export const TENANT_HEADER = 'x-tenant-slug';
export const PLATFORM_API_SEGMENT = 'platform';

export enum TenantStatus {
  Active = 'active',
  Suspended = 'suspended',
  Trial = 'trial',
  Cancelled = 'cancelled',
}

export enum AddonEntitlementStatus {
  Trial = 'trial',
  Active = 'active',
  GracePeriod = 'grace',
  ReadOnly = 'readonly',
  Suspended = 'suspended',
  Cancelled = 'cancelled',
}
