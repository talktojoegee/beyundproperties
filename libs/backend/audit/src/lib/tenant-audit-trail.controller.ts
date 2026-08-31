import { Controller, Get, Query } from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  exportTenantAuditTrailSchema,
  listTenantAuditTrailSchema,
} from '@saas/validation';
import { TenantAuditTrailService } from './tenant-audit-trail.service';

@Controller('audit-trail')
@RequireTenant()
export class TenantAuditTrailController {
  constructor(private readonly auditTrail: TenantAuditTrailService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.auditTrail.list(
      tenant.tenantId!,
      listTenantAuditTrailSchema.parse(query),
    );
  }

  @Get('export')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  export(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.auditTrail.export(
      tenant.tenantId!,
      exportTenantAuditTrailSchema.parse(query),
    );
  }
}
