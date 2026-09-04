export interface TenantAuditTrailEntry {
  id: string;
  source: string;
  addonSlug: string;
  module: string;
  action: string;
  summary: string;
  actorName: string | null;
  actorEmail: string | null;
  entityLabel: string | null;
  createdAt: string;
}

export interface TenantAuditTrailExportDocument {
  tenantName: string;
  generatedAt: Date;
  filterLabel: string;
  rows: TenantAuditTrailEntry[];
}
