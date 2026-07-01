export interface RoleSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionSlugs: string[];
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
