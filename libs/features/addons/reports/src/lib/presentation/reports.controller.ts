import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  generateTenantReportSchema,
  reportsAnalyticsQuerySchema,
  reportsDetailQuerySchema,
} from '@saas/validation';
import { ReportsDetailService } from '../application/reports-detail.service';
import { ReportsService } from '../application/reports.service';
import { REPORTS_PERMISSIONS } from '../reports.addon';

@Controller('reports')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.REPORTS)
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly detail: ReportsDetailService,
  ) {}

  @Get('overview')
  @RequirePermissions(REPORTS_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.reports.getOverview(tenant.tenantId!);
  }

  @Get('analytics')
  @RequirePermissions(REPORTS_PERMISSIONS.READ)
  analytics(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = reportsAnalyticsQuerySchema.parse(query);
    return this.reports.getAnalytics(tenant.tenantId!, parsed);
  }

  @Get('detail')
  @RequirePermissions(REPORTS_PERMISSIONS.READ)
  detailReport(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = reportsDetailQuerySchema.parse(query);
    return this.detail.getDetail(tenant.tenantId!, parsed);
  }

  @Post('export')
  @RequirePermissions(REPORTS_PERMISSIONS.READ)
  export(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(generateTenantReportSchema))
    body: ReturnType<typeof generateTenantReportSchema.parse>,
  ) {
    return this.reports.exportReport(
      tenant.tenantId!,
      body,
      user.email || 'Member',
    );
  }
}
