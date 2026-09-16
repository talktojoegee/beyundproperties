export interface RoleSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionSlugs: string[];
  /** custom | system | addon — helps clients render and filter assignable roles */
  kind?: 'custom' | 'system' | 'addon';
  /** For addon roles: underlying addon slug (e.g. leave) */
  addonSlug?: string | null;
  /** Whether this role can be manually assigned/unassigned */
  assignable?: boolean;
  /** Whether this role can be removed from a membership */
  removable?: boolean;
  /** Tenant has a local override of a global default template */
  isOverride?: boolean;
  /** Whether permissions can be edited for this tenant */
  editable?: boolean;
  /** Where the effective role row lives */
  source?: 'global' | 'tenant';
}

export interface PermissionDefinition {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  module: string;
}

export interface MembershipAuthorization {
  membershipId: string;
  roleSlugs: string[];
  permissions: string[];
}

export interface MembershipAccessMember {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isOwner: boolean;
  status: string;
  roles: RoleSummary[];
}
